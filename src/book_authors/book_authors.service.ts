import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookAuthor } from './entities/book-author-entity.js';
import { Book } from '../books/entities/book-entity.js';
import { Author } from '../authors/entities/author-entity.js';
import { CreateBookAuthorDto } from './dto/create-book-author-dto.js';
import { QueryBookAuthorDto } from './dto/query-book-author-dto.js';

@Injectable()
export class BookAuthorsService {
  constructor(
    @InjectRepository(BookAuthor)
    private readonly repo: Repository<BookAuthor>,
  ) {}

  findAll(query?: QueryBookAuthorDto): Promise<BookAuthor[]> {
    const where: Partial<Pick<BookAuthor, 'bookId' | 'authorId'>> = {};
    if (query?.bookId) where.bookId = query.bookId;
    if (query?.authorId) where.authorId = query.authorId;

    return this.repo.find({
      where,
      relations: { book: true, author: true },
    });
  }

  async findOne(bookId: string, authorId: string): Promise<BookAuthor> {
    const record = await this.repo.findOne({
      where: { bookId, authorId },
      relations: { book: true, author: true },
    });
    if (!record) {
      throw new NotFoundException('Relasi buku dan penulis tidak ditemukan');
    }
    return record;
  }

  async create(dto: CreateBookAuthorDto): Promise<BookAuthor> {
    const book = await this.repo.manager.findOne(Book, {
      where: { id: dto.bookId },
    });
    if (!book) {
      throw new NotFoundException(`Buku ${dto.bookId} tidak ditemukan`);
    }

    const author = await this.repo.manager.findOne(Author, {
      where: { id: dto.authorId },
    });
    if (!author) {
      throw new NotFoundException(`Penulis ${dto.authorId} tidak ditemukan`);
    }

    const existing = await this.repo.findOne({
      where: { bookId: dto.bookId, authorId: dto.authorId },
    });
    if (existing) {
      throw new ConflictException('Relasi buku dan penulis sudah ada');
    }

    await this.repo.save(
      this.repo.create({ bookId: dto.bookId, authorId: dto.authorId }),
    );
    return this.findOne(dto.bookId, dto.authorId);
  }

  async remove(
    bookId: string,
    authorId: string,
  ): Promise<{ bookId: string; authorId: string }> {
    const existing = await this.findOne(bookId, authorId);
    await this.repo.remove(existing);
    return { bookId, authorId };
  }
}
