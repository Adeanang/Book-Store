import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Payment } from './entities/payment-entity.js';
import { Order } from '../orders/entities/order-entity.js';
import { CreatePaymentDto } from './dto/create-payment-dto.js';
import { UpdatePaymentDto } from './dto/update-payment-dto.js';
import { UpdatePaymentStatusDto } from './dto/update-payment-status-dto.js';
import { QueryPaymentDto } from './dto/query-payment-dto.js';

const ALLOWED_PAYMENT_TRANSITIONS: Record<string, string[]> = {
  pending: ['paid', 'failed'],
  failed: ['pending'],
  paid: [],
};

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(query?: QueryPaymentDto): Promise<Payment[]> {
    const where: Partial<Pick<Payment, 'orderId' | 'status'>> = {};
    if (query?.orderId) where.orderId = query.orderId;
    if (query?.status) where.status = query.status;

    return this.repo.find({
      where,
      relations: { order: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.repo.findOne({
      where: { id },
      relations: { order: true },
    });
    if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
    return payment;
  }

  async create(dto: CreatePaymentDto): Promise<Payment> {
    const paymentId = await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id: dto.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
      if (order.status !== 'pending') {
        throw new BadRequestException(
          'Pembayaran hanya dapat dibuat untuk pesanan berstatus pending',
        );
      }

      const existing = await manager.findOne(Payment, {
        where: { orderId: dto.orderId },
      });
      if (existing) {
        throw new ConflictException('Pesanan ini sudah memiliki data pembayaran');
      }

      const status = dto.status ?? 'pending';
      const amount =
        dto.amount !== undefined ? dto.amount : Number(order.totalAmount);
      const paidAt =
        status === 'paid' ? (dto.paidAt ?? new Date()) : (dto.paidAt ?? null);

      const saved = await manager.save(
        manager.create(Payment, {
          orderId: dto.orderId,
          paymentMethod: dto.paymentMethod,
          amount,
          status,
          paidAt,
        }),
      );

      if (status === 'paid') {
        order.status = 'paid';
        await manager.save(order);
      }

      return saved.id;
    });

    return this.findOne(paymentId);
  }

  private async applyUpdate(
    manager: EntityManager,
    id: string,
    dto: UpdatePaymentDto | UpdatePaymentStatusDto,
  ) {
    const payment = await manager.findOne(Payment, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');

    if (payment.status === 'paid') {
      throw new BadRequestException(
        'Pembayaran yang sudah lunas bersifat final dan tidak dapat diubah',
      );
    }

    const fullDto = dto as UpdatePaymentDto;
    if (fullDto.paymentMethod !== undefined) {
      payment.paymentMethod = fullDto.paymentMethod;
    }
    if (fullDto.amount !== undefined) {
      payment.amount = fullDto.amount;
    }
    if (fullDto.paidAt !== undefined) {
      payment.paidAt = fullDto.paidAt;
    }

    if (dto.status && dto.status !== payment.status) {
      const allowed = ALLOWED_PAYMENT_TRANSITIONS[payment.status] ?? [];
      if (!allowed.includes(dto.status)) {
        throw new BadRequestException(
          `Transisi status pembayaran dari "${payment.status}" ke "${dto.status}" tidak diperbolehkan`,
        );
      }

      if (dto.status === 'paid') {
        const order = await manager.findOne(Order, {
          where: { id: payment.orderId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
        if (order.status !== 'pending') {
          throw new BadRequestException(
            'Pesanan harus berstatus pending sebelum pembayaran dapat dilunasi',
          );
        }

        order.status = 'paid';
        await manager.save(order);
        payment.paidAt = payment.paidAt ?? new Date();
      }

      payment.status = dto.status;
    }

    await manager.save(payment);
  }

  async update(id: string, dto: UpdatePaymentDto): Promise<Payment> {
    await this.dataSource.transaction(async (manager) => {
      await this.applyUpdate(manager, id, dto);
    });
    return this.findOne(id);
  }

  async updateStatus(id: string, dto: UpdatePaymentStatusDto): Promise<Payment> {
    await this.dataSource.transaction(async (manager) => {
      await this.applyUpdate(manager, id, dto);
    });
    return this.findOne(id);
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.dataSource.transaction(async (manager) => {
      const payment = await manager.findOne(Payment, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
      if (payment.status === 'paid') {
        throw new BadRequestException(
          'Pembayaran yang sudah lunas tidak dapat dihapus',
        );
      }
      await manager.remove(payment);
    });
    return { id };
  }
}
