import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { OrdersService } from './orders.service.js';
import { Order } from './entities/order-entity.js';
import { Customer } from '../customers/entities/customer-entity.js';
import { Book } from '../books/entities/book-entity.js';
import { OrderItem } from '../order_items/entities/order-item-entity.js';

describe('OrdersService', () => {
  const customerId = '11111111-1111-4111-8111-111111111111';
  const bookId1 = '22222222-2222-4222-8222-222222222222';
  const bookId2 = '33333333-3333-4333-8333-333333333333';
  const orderId = '44444444-4444-4444-8444-444444444444';

  function createService(managerOverrides: Record<string, unknown> = {}) {
    const manager = {
      findOne: vi.fn(),
      find: vi.fn(),
      create: vi.fn((_entity, data) => ({ ...data })),
      save: vi.fn(async (data) => {
        if (!Array.isArray(data) && !data.id && data.orderNumber) {
          return { ...data, id: orderId };
        }
        return data;
      }),
      increment: vi.fn(),
      ...managerOverrides,
    };

    const repo = {
      find: vi.fn(),
      findOne: vi.fn().mockResolvedValue({
        id: orderId,
        customerId,
        status: 'pending',
        totalAmount: 300000,
        items: [],
      }),
    } as unknown as Repository<Order>;

    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as DataSource;

    const service = new OrdersService(repo, dataSource);
    return { service, manager, repo };
  }

  it('should reject duplicate bookId in a single order', async () => {
    const { service } = createService();

    await expect(
      service.create({
        customerId,
        items: [
          { bookId: bookId1, quantity: 1 },
          { bookId: bookId1, quantity: 2 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should checkout multi-item order, snapshot prices, and decrement stock', async () => {
    const books = new Map<string, Partial<Book>>([
      [bookId1, { id: bookId1, title: 'Clean Code', price: 150000, stock: 5, isAvailable: true }],
      [bookId2, { id: bookId2, title: 'Refactoring', price: 200000, stock: 3, isAvailable: true }],
    ]);

    const { service, manager } = createService({
      findOne: vi.fn(async (entity, opts) => {
        if (entity === Customer) return { id: customerId };
        if (entity === Book) return books.get(opts.where.id) ?? null;
        return null;
      }),
    });

    await service.create({
      customerId,
      items: [
        { bookId: bookId2, quantity: 1 },
        { bookId: bookId1, quantity: 2 },
      ],
    });

    expect(books.get(bookId1)?.stock).toBe(3);
    expect(books.get(bookId2)?.stock).toBe(2);
    expect(manager.save).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId,
        status: 'pending',
        totalAmount: 500000,
      }),
    );
  });

  it('should fail and throw when stock is insufficient', async () => {
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Customer) return { id: customerId };
        if (entity === Book) {
          return { id: bookId1, title: 'Clean Code', price: 150000, stock: 1, isAvailable: true };
        }
        return null;
      }),
    });

    await expect(
      service.create({
        customerId,
        items: [{ bookId: bookId1, quantity: 2 }],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should restore stock when cancelling a pending order', async () => {
    const order = { id: orderId, status: 'pending' };
    const { service, manager } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Order) return order;
        return null;
      }),
      find: vi.fn(async (entity) => {
        if (entity === OrderItem) return [{ bookId: bookId1, quantity: 2 }];
        return [];
      }),
    });

    await service.updateStatus(orderId, { status: 'cancelled' });

    expect(manager.increment).toHaveBeenCalledWith(
      Book,
      { id: bookId1 },
      'stock',
      2,
    );
    expect(order.status).toBe('cancelled');
  });

  it('should reject cancelling a shipped order', async () => {
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Order) return { id: orderId, status: 'shipped' };
        return null;
      }),
    });

    await expect(
      service.updateStatus(orderId, { status: 'cancelled' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should throw NotFoundException when order does not exist', async () => {
    const { service } = createService({
      findOne: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.updateStatus(orderId, { status: 'paid' }),
    ).rejects.toThrow(NotFoundException);
  });
});
