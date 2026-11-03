import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Shipment } from './entities/shipment-entity.js';

@Injectable()
export class ShipmentService extends CrudService<Shipment> {
  constructor(@InjectRepository(Shipment) repo: Repository<Shipment>) {
    super(repo, { order: true });
  }
}
