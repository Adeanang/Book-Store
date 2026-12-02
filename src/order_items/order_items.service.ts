import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { OrderItem } from './entities/order-item-entity.js';
import { Order } from '../orders/entities/order-entity.js';
import { Book } from '../books/entities/book-entity.js';
import { Payment } from '../payments/entities/payment-entity.js';
import { CreateOrderItemDto } from './dto/create-order-item-dto.js';
import { UpdateOrderItemDto } from './dto/update-order-item-dto.js';

@Injectable()
export class OrderItemsService {
  constructor(
    @InjectRepository(OrderItem)
    private readonly repo: Repository<OrderItem>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(orderId?: string): Promise<OrderItem[]> {
    return this.repo.find({
      where: orderId ? { orderId } : {},
      relations: { order: true, book: true },
    });
  }

  async findOne(id: string): Promise<OrderItem> {
    const item = await this.repo.findOne({
      where: { id },
      relations: { order: true, book: true },
    });
    if (!item) {
      throw new NotFoundException('Item pesanan tidak ditemukan');
    }
    return item;
  }

  private async ensurePendingOrderWithoutPayment(
    manager: EntityManager,
    orderId: string,
  ): Promise<Order> {
    const order = await manager.findOne(Order, {
      where: { id: orderId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    if (order.status !== 'pending') {
      throw new BadRequestException(
        'Item hanya dapat diubah selama pesanan berstatus pending',
      );
    }

    const payment = await manager.findOne(Payment, { where: { orderId } });
    if (payment) {
      throw new BadRequestException(
        'Item tidak dapat diubah karena pesanan sudah memiliki pembayaran',
      );
    }

    return order;
  }

  private async recalculateOrderTotal(
    manager: EntityManager,
    order: Order,
  ): Promise<void> {
    const items = await manager.find(OrderItem, {
      where: { orderId: order.id },
    });
    const total = items.reduce((sum, entry) => sum + Number(entry.subtotal), 0);
    order.totalAmount = Math.round(total * 100) / 100;
    await manager.save(order);
  }

  async create(dto: CreateOrderItemDto): Promise<OrderItem> {
    const itemId = await this.dataSource.transaction(async (manager) => {
      const order = await this.ensurePendingOrderWithoutPayment(
        manager,
        dto.orderId,
      );

      const duplicate = await manager.findOne(OrderItem, {
        where: { orderId: dto.orderId, bookId: dto.bookId },
      });
      if (duplicate) {
        throw new ConflictException(
          'Buku yang sama tidak boleh muncul dua kali dalam satu pesanan',
        );
      }

      const book = await manager.findOne(Book, {
        where: { id: dto.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException(`Buku ${dto.bookId} tidak ditemukan`);
      }
      if (!book.isAvailable || book.stock < dto.quantity) {
        throw new BadRequestException(
          `Stok buku "${book.title}" tidak cukup (tersisa ${book.stock})`,
        );
      }

      book.stock -= dto.quantity;
      await manager.save(book);

      const price = Number(book.price);
      const subtotal = Math.round(price * dto.quantity * 100) / 100;
      const saved = await manager.save(
        manager.create(OrderItem, {
          orderId: dto.orderId,
          bookId: dto.bookId,
          quantity: dto.quantity,
          price,
          subtotal,
        }),
      );

      await this.recalculateOrderTotal(manager, order);
      return saved.id;
    });

    return this.findOne(itemId);
  }

  async update(id: string, dto: UpdateOrderItemDto): Promise<OrderItem> {
    await this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(OrderItem, { where: { id } });
      if (!item) {
        throw new NotFoundException('Item pesanan tidak ditemukan');
      }

      const order = await this.ensurePendingOrderWithoutPayment(
        manager,
        item.orderId,
      );

      const delta = dto.quantity - item.quantity;
      if (delta !== 0) {
        const book = await manager.findOne(Book, {
          where: { id: item.bookId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!book) {
          throw new NotFoundException(`Buku ${item.bookId} tidak ditemukan`);
        }

        if (delta > 0) {
          if (!book.isAvailable || book.stock < delta) {
            throw new BadRequestException(
              `Stok buku "${book.title}" tidak cukup (tersisa ${book.stock})`,
            );
          }
          book.stock -= delta;
        } else {
          book.stock += Math.abs(delta);
        }
        await manager.save(book);
      }

      item.quantity = dto.quantity;
      item.subtotal = Math.round(Number(item.price) * dto.quantity * 100) / 100;
      await manager.save(item);

      await this.recalculateOrderTotal(manager, order);
    });

    return this.findOne(id);
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(OrderItem, { where: { id } });
      if (!item) {
        throw new NotFoundException('Item pesanan tidak ditemukan');
      }

      const order = await this.ensurePendingOrderWithoutPayment(
        manager,
        item.orderId,
      );

      const itemCount = await manager.count(OrderItem, {
        where: { orderId: item.orderId },
      });
      if (itemCount <= 1) {
        throw new BadRequestException(
          'Menghapus item terakhir ditolak; batalkan pesanan jika batal membeli',
        );
      }

      await manager.increment(Book, { id: item.bookId }, 'stock', item.quantity);
      await manager.remove(item);

      await this.recalculateOrderTotal(manager, order);
    });

    return { id };
  }
}
