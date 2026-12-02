import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { CustomerAddress } from './entities/customer-addresses-entity.js';

@Injectable()
export class CustomerAddressService extends CrudService<CustomerAddress> {
  constructor(@InjectRepository(CustomerAddress) repo: Repository<CustomerAddress>) {
    super(repo, { customer: true });
  }

  override findAll(customerId?: string): Promise<CustomerAddress[]> {
    if (!customerId) {
      return super.findAll();
    }
    return this.repo.find({
      where: { customerId },
      relations: this.relations,
    });
  }
}
