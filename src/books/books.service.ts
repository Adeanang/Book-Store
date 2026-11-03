import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service.js';
import { Book } from './entities/book-entity.js';
import { BookAuthor } from '../book_authors/entities/book-author-entity.js';
import { CreateBookDto } from './dto/create-book-dto.js';
import { UpdateBookDto } from './dto/update-book-dto.js';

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
    const book = await super.create(data);
    if (authorIds) await this.syncAuthors(book.id, authorIds);
    return this.findOne(book.id);
  }

  // PATCH /books/:id
  override async update(id: string, dto: UpdateBookDto): Promise<Book> {
    const { authorIds, ...data } = dto;
    await super.update(id, data);
    if (authorIds) await this.syncAuthors(id, authorIds);
    return this.findOne(id);
  }
}
