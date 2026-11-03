import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Payment } from './entities/payment-entity.js';

@Injectable()
export class PaymentService extends CrudService<Payment> {
  constructor(@InjectRepository(Payment) repo: Repository<Payment>) {
    super(repo, { order: true });
  }
}
