import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Customer } from './entities/customer-entity.js';
import { Order } from '../orders/entities/order-entity.js';

@Injectable()
export class CustomerService extends CrudService<Customer> {
  constructor(@InjectRepository(Customer) repo: Repository<Customer>) {
    super(repo, { addresses: true });
  }

  async findOrders(id: string): Promise<Order[]> {
    await this.findOne(id);
    return this.repo.manager.find(Order, {
      where: { customerId: id },
      relations: {
        items: { book: true },
        payment: true,
        shipment: true,
      },
      order: { createdAt: 'DESC' },
    });
  }
}
