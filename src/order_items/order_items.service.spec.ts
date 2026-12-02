import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { OrderItemsService } from './order_items.service.js';
import { OrderItem } from './entities/order-item-entity.js';
import { Order } from '../orders/entities/order-entity.js';
import { Book } from '../books/entities/book-entity.js';
import { Payment } from '../payments/entities/payment-entity.js';

describe('OrderItemsService', () => {
  const orderId = '11111111-1111-4111-8111-111111111111';
  const bookId = '22222222-2222-4222-8222-222222222222';
  const itemId = '33333333-3333-4333-8333-333333333333';

  function createService(managerOverrides: Record<string, unknown> = {}) {
    const manager = {
      findOne: vi.fn(),
      find: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(2),
      create: vi.fn((_entity, data) => ({ ...data })),
      save: vi.fn(async (data) => ({ id: itemId, ...data })),
      remove: vi.fn(),
      increment: vi.fn(),
      ...managerOverrides,
    };

    const repo = {
      find: vi.fn(),
      findOne: vi.fn().mockResolvedValue({ id: itemId, orderId, bookId, quantity: 2 }),
    } as unknown as Repository<OrderItem>;

    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as DataSource;

    return { service: new OrderItemsService(repo, dataSource), manager };
  }

  it('should reject adding duplicate book to an order', async () => {
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Order) return { id: orderId, status: 'pending' };
        if (entity === Payment) return null;
        if (entity === OrderItem) return { id: itemId, orderId, bookId };
        return null;
      }),
    });

    await expect(
      service.create({ orderId, bookId, quantity: 1 }),
    ).rejects.toThrow(ConflictException);
  });

  it('should reject changing item if order already has a payment', async () => {
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Order) return { id: orderId, status: 'pending' };
        if (entity === Payment) return { id: 'pay-1', orderId };
        return null;
      }),
    });

    await expect(
      service.create({ orderId, bookId, quantity: 1 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject removing the last item of an order', async () => {
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === OrderItem) return { id: itemId, orderId, bookId, quantity: 1 };
        if (entity === Order) return { id: orderId, status: 'pending' };
        if (entity === Payment) return null;
        return null;
      }),
      count: vi.fn().mockResolvedValue(1),
    });

    await expect(service.remove(itemId)).rejects.toThrow(BadRequestException);
  });

  it('should adjust stock delta and recalculate totalAmount when updating quantity', async () => {
    const book = { id: bookId, title: 'Clean Code', price: 100000, stock: 5, isAvailable: true };
    const order = { id: orderId, status: 'pending', totalAmount: 200000 };
    const item = { id: itemId, orderId, bookId, quantity: 2, price: 100000, subtotal: 200000 };

    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === OrderItem) return item;
        if (entity === Order) return order;
        if (entity === Payment) return null;
        if (entity === Book) return book;
        return null;
      }),
      find: vi.fn(async () => [item]),
    });

    await service.update(itemId, { quantity: 4 });

    expect(book.stock).toBe(3);
    expect(item.subtotal).toBe(400000);
    expect(order.totalAmount).toBe(400000);
  });
});
