import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Publisher } from './entities/publisher-entity.js';

@Injectable()
export class PublisherService extends CrudService<Publisher> {
  constructor(@InjectRepository(Publisher) repo: Repository<Publisher>) {
    super(repo);
  }
}
