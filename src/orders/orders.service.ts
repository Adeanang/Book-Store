import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { Order } from './entities/order-entity.js';
import { OrderItem } from '../order_items/entities/order-item-entity.js';
import { Book } from '../books/entities/book-entity.js';
import { Customer } from '../customers/entities/customer-entity.js';
import { CreateOrderDto } from './dto/create-order-dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status-dto.js';
import { QueryOrderDto } from './dto/query-order-dto.js';

const RELATIONS = {
  customer: true,
  items: { book: true },
  payment: true,
  shipment: true,
} as const;

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly repo: Repository<Order>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(query?: QueryOrderDto) {
    const where: Partial<Pick<Order, 'customerId' | 'status'>> = {};
    if (query?.customerId) where.customerId = query.customerId;
    if (query?.status) where.status = query.status;

    return this.repo.find({
      where,
      relations: RELATIONS,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const order = await this.repo.findOne({ where: { id }, relations: RELATIONS });
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    return order;
  }

  // Checkout: harga disimpan sebagai snapshot, total dihitung dari item,
  // stok dikurangi. Semua dalam satu transaksi (gagal satu = batal semua).
  async create(dto: CreateOrderDto) {
    const uniqueIds = new Set(dto.items.map((item) => item.bookId));
    if (uniqueIds.size !== dto.items.length) {
      throw new BadRequestException(
        'Buku yang sama tidak boleh muncul dua kali dalam satu pesanan',
      );
    }

    // Urutkan berdasarkan bookId untuk mencegah deadlock saat transaksi bersamaan
    const sortedItems = [...dto.items].sort((a, b) =>
      a.bookId.localeCompare(b.bookId),
    );

    const orderId = await this.dataSource.transaction(async (manager) => {
      const customer = await manager.findOne(Customer, {
        where: { id: dto.customerId },
      });
      if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');

      let total = 0;
      const items: OrderItem[] = [];

      for (const line of sortedItems) {
        const book = await manager.findOne(Book, {
          where: { id: line.bookId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!book) throw new NotFoundException(`Buku ${line.bookId} tidak ditemukan`);
        if (!book.isAvailable || book.stock < line.quantity) {
          throw new BadRequestException(
            `Stok buku "${book.title}" tidak cukup (tersisa ${book.stock})`,
          );
        }

        const price = Number(book.price);
        const subtotal = Math.round(price * line.quantity * 100) / 100;
        total += subtotal;

        book.stock -= line.quantity;
        await manager.save(book);

        items.push(
          manager.create(OrderItem, {
            bookId: book.id,
            quantity: line.quantity,
            price,
            subtotal,
          }),
        );
      }

      const order = await manager.save(
        manager.create(Order, {
          customerId: dto.customerId,
          orderNumber: `ORD-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`,
          status: 'pending',
          totalAmount: Math.round(total * 100) / 100,
        }),
      );

      for (const item of items) item.orderId = order.id;
      await manager.save(items);
      return order.id;
    });

    return this.findOne(orderId);
  }

  // PATCH /orders/:id dan /orders/:id/status — jika dibatalkan, stok dikembalikan
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Pesanan tidak ditemukan');

      if (order.status === dto.status) {
        return;
      }

      const allowed = ALLOWED_TRANSITIONS[order.status] ?? [];
      if (!allowed.includes(dto.status)) {
        throw new BadRequestException(
          `Transisi status pesanan dari "${order.status}" ke "${dto.status}" tidak diperbolehkan`,
        );
      }

      if (dto.status === 'cancelled') {
        const items = await manager.find(OrderItem, {
          where: { orderId: order.id },
          order: { bookId: 'ASC' },
        });
        for (const item of items) {
          await manager.increment(Book, { id: item.bookId }, 'stock', item.quantity);
        }
      }

      order.status = dto.status;
      await manager.save(order);
    });

    return this.findOne(id);
  }
}
