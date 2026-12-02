import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Publisher } from './entities/publisher-entity.js';
import { Book } from '../books/entities/book-entity.js';

@Injectable()
export class PublisherService extends CrudService<Publisher> {
  constructor(@InjectRepository(Publisher) repo: Repository<Publisher>) {
    super(repo);
  }

  override async remove(id: string): Promise<{ id: string }> {
    await this.findOne(id);
    const usedCount = await this.repo.manager.count(Book, {
      where: { publisherId: id },
      withDeleted: true,
    });
    if (usedCount > 0) {
      throw new BadRequestException(
        'Penerbit tidak dapat dihapus karena masih digunakan oleh buku',
      );
    }
    return super.remove(id);
  }
}
