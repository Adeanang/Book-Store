import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Book } from './entities/book-entity.js';
import { BookAuthor } from '../book_authors/entities/book-author-entity.js';
import { Category } from '../categories/entities/category-entity.js';
import { Publisher } from '../publishers/entities/publisher-entity.js';
import { Author } from '../authors/entities/author-entity.js';
import { CreateBookDto } from './dto/create-book-dto.js';
import { UpdateBookDto } from './dto/update-book-dto.js';
import { QueryBookDto } from './dto/query-book-dto.js';

@Injectable()
export class BooksService extends CrudService<Book> {
  constructor(
    @InjectRepository(Book) repo: Repository<Book>,
    @InjectRepository(BookAuthor)
    private readonly bookAuthorRepo: Repository<BookAuthor>,
  ) {
    super(repo, {
      category: true,
      publisher: true,
      bookAuthors: { author: true },
    });
  }

  override async findAll(query?: QueryBookDto): Promise<Book[]> {
    if (
      !query ||
      (!query.search &&
        !query.categoryId &&
        !query.publisherId &&
        query.isAvailable === undefined)
    ) {
      return super.findAll();
    }

    const qb = this.repo
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.category', 'category')
      .leftJoinAndSelect('book.publisher', 'publisher')
      .leftJoinAndSelect('book.bookAuthors', 'bookAuthors')
      .leftJoinAndSelect('bookAuthors.author', 'author');

    if (query.search) {
      qb.andWhere('(book.title ILIKE :search OR book.isbn ILIKE :search)', {
        search: `%${query.search.trim()}%`,
      });
    }
    if (query.categoryId) {
      qb.andWhere('book.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }
    if (query.publisherId) {
      qb.andWhere('book.publisherId = :publisherId', {
        publisherId: query.publisherId,
      });
    }
    if (query.isAvailable !== undefined) {
      qb.andWhere('book.isAvailable = :isAvailable', {
        isAvailable: query.isAvailable,
      });
    }

    return qb.orderBy('book.createdAt', 'DESC').getMany();
  }

  private async validateRelations(
    categoryId?: string,
    publisherId?: string,
    authorIds?: string[],
  ) {
    if (categoryId) {
      const category = await this.repo.manager.findOne(Category, {
        where: { id: categoryId },
      });
      if (!category) {
        throw new NotFoundException(`Kategori ${categoryId} tidak ditemukan`);
      }
    }

    if (publisherId) {
      const publisher = await this.repo.manager.findOne(Publisher, {
        where: { id: publisherId },
      });
      if (!publisher) {
        throw new NotFoundException(`Penerbit ${publisherId} tidak ditemukan`);
      }
    }

    if (authorIds && authorIds.length > 0) {
      const authors = await this.repo.manager.find(Author, {
        where: { id: In(authorIds) },
      });
      if (authors.length !== authorIds.length) {
        throw new BadRequestException('Sebagian authorIds tidak ditemukan');
      }
    }
  }

  private async syncAuthors(bookId: string, authorIds: string[]) {
    await this.bookAuthorRepo.delete({ bookId });
    if (authorIds.length > 0) {
      await this.bookAuthorRepo.save(
        authorIds.map((authorId) => ({ bookId, authorId })),
      );
    }
  }

  // POST /books
  override async create(dto: CreateBookDto): Promise<Book> {
    const { authorIds, ...data } = dto;
    await this.validateRelations(data.categoryId, data.publisherId, authorIds);

    const payload = {
      ...data,
      isAvailable:
        data.isAvailable !== undefined
          ? data.isAvailable
          : (data.stock ?? 0) > 0,
    };

    const book = await super.create(payload);
    if (authorIds) await this.syncAuthors(book.id, authorIds);
    return this.findOne(book.id);
  }

  // PUT /books/:id
  async replace(id: string, dto: CreateBookDto): Promise<Book> {
    const { authorIds, ...data } = dto;
    await this.validateRelations(data.categoryId, data.publisherId, authorIds);

    const payload = {
      ...data,
      author: data.author ?? null,
      publishedYear: data.publishedYear ?? 0,
      price: data.price ?? 0,
      stock: data.stock ?? 0,
      isAvailable:
        data.isAvailable !== undefined
          ? data.isAvailable
          : (data.stock ?? 0) > 0,
      categoryId: data.categoryId ?? null,
      publisherId: data.publisherId ?? null,
    };

    await super.update(id, payload);
    await this.syncAuthors(id, authorIds ?? []);
    return this.findOne(id);
  }

  // PATCH /books/:id
  override async update(id: string, dto: UpdateBookDto): Promise<Book> {
    const { authorIds, ...data } = dto;
    await this.validateRelations(data.categoryId, data.publisherId, authorIds);
    await super.update(id, data);
    if (authorIds) await this.syncAuthors(id, authorIds);
    return this.findOne(id);
  }
}
