import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { BookAuthorsService } from './book_authors.service.js';
import { CreateBookAuthorDto } from './dto/create-book-author-dto.js';
import { QueryBookAuthorDto } from './dto/query-book-author-dto.js';

@Controller('book-authors')
export class BookAuthorsController {
  constructor(private readonly service: BookAuthorsService) {}

  @Get()
  findAll(@Query() query: QueryBookAuthorDto) {
    return this.service.findAll(query);
  }

  @Get(':bookId/:authorId')
  findOne(
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Param('authorId', ParseUUIDPipe) authorId: string,
  ) {
    return this.service.findOne(bookId, authorId);
  }

  @Post()
  create(@Body() dto: CreateBookAuthorDto) {
    return this.service.create(dto);
  }

  @Delete(':bookId/:authorId')
  remove(
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Param('authorId', ParseUUIDPipe) authorId: string,
  ) {
    return this.service.remove(bookId, authorId);
  }
}
