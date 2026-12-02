import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Shipment } from './entities/shipment-entity.js';
import { Order } from '../orders/entities/order-entity.js';
import { CreateShipmentDto } from './dto/create-shipment-dto.js';
import { UpdateShipmentDto } from './dto/update-shipment-dto.js';
import { UpdateShipmentStatusDto } from './dto/update-shipment-status-dto.js';
import { QueryShipmentDto } from './dto/query-shipment-dto.js';

const ALLOWED_SHIPMENT_TRANSITIONS: Record<string, string[]> = {
  pending: ['shipped'],
  shipped: ['delivered'],
  delivered: [],
};

@Injectable()
export class ShipmentService {
  constructor(
    @InjectRepository(Shipment) private readonly repo: Repository<Shipment>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(query?: QueryShipmentDto): Promise<Shipment[]> {
    const where: Partial<Pick<Shipment, 'orderId' | 'status'>> = {};
    if (query?.orderId) where.orderId = query.orderId;
    if (query?.status) where.status = query.status;

    return this.repo.find({
      where,
      relations: { order: true },
    });
  }

  async findOne(id: string): Promise<Shipment> {
    const shipment = await this.repo.findOne({
      where: { id },
      relations: { order: true },
    });
    if (!shipment) throw new NotFoundException('Pengiriman tidak ditemukan');
    return shipment;
  }

  async create(dto: CreateShipmentDto): Promise<Shipment> {
    const shipmentId = await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id: dto.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
      if (order.status !== 'paid') {
        throw new BadRequestException(
          'Pengiriman hanya dapat dibuat untuk pesanan yang sudah dibayar (paid)',
        );
      }

      const existing = await manager.findOne(Shipment, {
        where: { orderId: dto.orderId },
      });
      if (existing) {
        throw new ConflictException('Pesanan ini sudah memiliki data pengiriman');
      }

      const status = dto.status ?? 'pending';
      if (status === 'delivered') {
        throw new BadRequestException(
          'Pengiriman harus melalui status pending atau shipped terlebih dahulu',
        );
      }
      if (status === 'shipped' && !dto.trackingNumber?.trim()) {
        throw new BadRequestException(
          'Nomor resi wajib diisi sebelum status berubah menjadi shipped',
        );
      }

      const saved = await manager.save(
        manager.create(Shipment, {
          orderId: dto.orderId,
          courier: dto.courier,
          trackingNumber: dto.trackingNumber ?? null,
          status,
          shippedAt:
            status === 'shipped' ? (dto.shippedAt ?? new Date()) : (dto.shippedAt ?? null),
          deliveredAt: dto.deliveredAt ?? null,
        }),
      );

      order.status = status === 'shipped' ? 'shipped' : 'processing';
      await manager.save(order);

      return saved.id;
    });

    return this.findOne(shipmentId);
  }

  private async applyUpdate(
    manager: EntityManager,
    id: string,
    dto: UpdateShipmentDto | UpdateShipmentStatusDto,
  ) {
    const shipment = await manager.findOne(Shipment, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!shipment) throw new NotFoundException('Pengiriman tidak ditemukan');

    const fullDto = dto as UpdateShipmentDto;
    if (fullDto.courier !== undefined) {
      shipment.courier = fullDto.courier;
    }
    if (dto.trackingNumber !== undefined) {
      shipment.trackingNumber = dto.trackingNumber;
    }
    if (fullDto.shippedAt !== undefined) {
      shipment.shippedAt = fullDto.shippedAt;
    }
    if (fullDto.deliveredAt !== undefined) {
      shipment.deliveredAt = fullDto.deliveredAt;
    }

    if (dto.status && dto.status !== shipment.status) {
      const allowed = ALLOWED_SHIPMENT_TRANSITIONS[shipment.status] ?? [];
      if (!allowed.includes(dto.status)) {
        throw new BadRequestException(
          `Transisi status pengiriman dari "${shipment.status}" ke "${dto.status}" tidak diperbolehkan`,
        );
      }

      const order = await manager.findOne(Order, {
        where: { id: shipment.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Pesanan tidak ditemukan');

      if (dto.status === 'shipped') {
        if (!shipment.trackingNumber?.trim()) {
          throw new BadRequestException(
            'Nomor resi wajib diisi sebelum status berubah menjadi shipped',
          );
        }
        shipment.shippedAt = shipment.shippedAt ?? new Date();
        order.status = 'shipped';
        await manager.save(order);
      } else if (dto.status === 'delivered') {
        shipment.deliveredAt = shipment.deliveredAt ?? new Date();
        order.status = 'completed';
        await manager.save(order);
      }

      shipment.status = dto.status;
    }

    await manager.save(shipment);
  }

  async update(id: string, dto: UpdateShipmentDto): Promise<Shipment> {
    await this.dataSource.transaction(async (manager) => {
      await this.applyUpdate(manager, id, dto);
    });
    return this.findOne(id);
  }

  async updateStatus(
    id: string,
    dto: UpdateShipmentStatusDto,
  ): Promise<Shipment> {
    await this.dataSource.transaction(async (manager) => {
      await this.applyUpdate(manager, id, dto);
    });
    return this.findOne(id);
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.dataSource.transaction(async (manager) => {
      const shipment = await manager.findOne(Shipment, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!shipment) throw new NotFoundException('Pengiriman tidak ditemukan');
      if (shipment.status !== 'pending') {
        throw new BadRequestException(
          'Hanya pengiriman berstatus pending yang dapat dihapus',
        );
      }

      const order = await manager.findOne(Order, {
        where: { id: shipment.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (order && order.status === 'processing') {
        order.status = 'paid';
        await manager.save(order);
      }

      await manager.remove(shipment);
    });
    return { id };
  }
}
