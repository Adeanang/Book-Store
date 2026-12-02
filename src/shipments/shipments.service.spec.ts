import { BadRequestException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { ShipmentService } from './shipments.service.js';
import { Shipment } from './entities/shipment-entity.js';
import { Order } from '../orders/entities/order-entity.js';

describe('ShipmentService', () => {
  const orderId = '11111111-1111-4111-8111-111111111111';
  const shipmentId = '22222222-2222-4222-8222-222222222222';

  function createService(managerOverrides: Record<string, unknown> = {}) {
    const manager = {
      findOne: vi.fn(),
      create: vi.fn((_entity, data) => ({ ...data })),
      save: vi.fn(async (data) => ({ id: shipmentId, ...data })),
      remove: vi.fn(),
      ...managerOverrides,
    };

    const repo = {
      find: vi.fn(),
      findOne: vi.fn().mockResolvedValue({ id: shipmentId, orderId, status: 'pending' }),
    } as unknown as Repository<Shipment>;

    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as DataSource;

    return { service: new ShipmentService(repo, dataSource), manager };
  }

  it('should move order status from paid to processing when shipment is created', async () => {
    const order = { id: orderId, status: 'paid' };
    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Order) return order;
        if (entity === Shipment) return null;
        return null;
      }),
    });

    await service.create({ orderId, courier: 'JNE' });
    expect(order.status).toBe('processing');
  });

  it('should reject shipping without trackingNumber', async () => {
    const order = { id: orderId, status: 'processing' };
    const shipment = { id: shipmentId, orderId, status: 'pending', trackingNumber: null };

    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Shipment) return shipment;
        if (entity === Order) return order;
        return null;
      }),
    });

    await expect(
      service.updateStatus(shipmentId, { status: 'shipped' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should sync order status to shipped and completed across lifecycle', async () => {
    const order = { id: orderId, status: 'processing' };
    const shipment = {
      id: shipmentId,
      orderId,
      status: 'pending',
      trackingNumber: 'JNE123456',
      shippedAt: null as Date | null,
      deliveredAt: null as Date | null,
    };

    const { service } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Shipment) return shipment;
        if (entity === Order) return order;
        return null;
      }),
    });

    await service.updateStatus(shipmentId, { status: 'shipped' });
    expect(shipment.status).toBe('shipped');
    expect(order.status).toBe('shipped');

    await service.updateStatus(shipmentId, { status: 'delivered' });
    expect(shipment.status).toBe('delivered');
    expect(order.status).toBe('completed');
  });

  it('should revert order status from processing to paid when pending shipment is deleted', async () => {
    const order = { id: orderId, status: 'processing' };
    const shipment = { id: shipmentId, orderId, status: 'pending' };

    const { service, manager } = createService({
      findOne: vi.fn(async (entity) => {
        if (entity === Shipment) return shipment;
        if (entity === Order) return order;
        return null;
      }),
    });

    await service.remove(shipmentId);
    expect(order.status).toBe('paid');
    expect(manager.remove).toHaveBeenCalledWith(shipment);
  });
});
