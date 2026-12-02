import { BadRequestException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { PaymentService } from './payments.service.js';
import { Payment } from './entities/payment-entity.js';
import { Order } from '../orders/entities/order-entity.js';

describe('PaymentService', () => {
  const orderId = '11111111-1111-4111-8111-111111111111';
  const paymentId = '22222222-2222-4222-8222-222222222222';

  function createService(managerOverrides: Record<string, unknown> = {}) {
    const manager = {
      findOne: vi.fn(),
      create: vi.fn((_entity, data) => ({ ...data })),
      save: vi.fn(async (data) => ({ id: paymentId, ...data })),
      remove: vi.fn(),
      ...managerOverrides,
    };

    const repo = {
      find: vi.fn(),
      findOne: vi.fn().mockResolvedValue({ id: paymentId, orderId, status: 'paid' }),
    } as unknown as Repository<Payment>;

    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as DataSource;

    return { service: new PaymentService(repo, dataSource), manager };
  }

  it('should sync order status to paid when payment becomes paid', async () => {
    const order = { id: orderId, status: 'pending', totalAmount: 300000 };
    const payment = { id: paymentId, orderId, status: 'pending', paidAt: null };

    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Payment) return payment;
        if (entity === Order) return order;
        return null;
      }),
    });

    await service.updateStatus(paymentId, { status: 'paid' });

    expect(payment.status).toBe('paid');
    expect(payment.paidAt).toBeInstanceOf(Date);
    expect(order.status).toBe('paid');
  });

  it('should reject updating or deleting a paid payment', async () => {
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Payment) return { id: paymentId, orderId, status: 'paid' };
        return null;
      }),
    });

    await expect(
      service.updateStatus(paymentId, { status: 'failed' }),
    ).rejects.toThrow(BadRequestException);

    await expect(service.remove(paymentId)).rejects.toThrow(BadRequestException);
  });

  it('should allow failed -> pending retry', async () => {
    const payment = { id: paymentId, orderId, status: 'failed' };
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Payment) return payment;
        return null;
      }),
    });

    await service.updateStatus(paymentId, { status: 'pending' });
    expect(payment.status).toBe('pending');
  });
});
