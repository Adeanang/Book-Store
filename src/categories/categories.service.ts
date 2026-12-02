import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Category } from './entities/category-entity.js';
import { Book } from '../books/entities/book-entity.js';

@Injectable()
export class CategoryService extends CrudService<Category> {
  constructor(@InjectRepository(Category) repo: Repository<Category>) {
    super(repo, { books: true });
  }

  override async remove(id: string): Promise<{ id: string }> {
    await this.findOne(id);
    const usedCount = await this.repo.manager.count(Book, {
      where: { categoryId: id },
      withDeleted: true,
    });
    if (usedCount > 0) {
      throw new BadRequestException(
        'Kategori tidak dapat dihapus karena masih digunakan oleh buku',
      );
    }
    return super.remove(id);
  }
}
