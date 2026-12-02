import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { BooksService } from './books.service.js';
import { CreateBookDto } from './dto/create-book-dto.js';
import { UpdateBookDto } from './dto/update-book-dto.js';
import { QueryBookDto } from './dto/query-book-dto.js';

@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  // GET /books
  @Get()
  getBooks(@Query() query: QueryBookDto) {
    return this.booksService.findAll(query);
  }

  // GET /books/:id
  @Get(':id')
  getBookById(@Param('id', ParseUUIDPipe) id: string) {
    return this.booksService.findOne(id);
  }

  // POST /books
  @Post()
  createBook(@Body() createBookDto: CreateBookDto) {
    return this.booksService.create(createBookDto);
  }

  // PUT /books/:id
  @Put(':id')
  replaceBook(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() createBookDto: CreateBookDto,
  ) {
    return this.booksService.replace(id, createBookDto);
  }

  // PATCH /books/:id
  @Patch(':id')
  updateBook(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateBookDto: UpdateBookDto,
  ) {
    return this.booksService.update(id, updateBookDto);
  }

  // DELETE /books/:id (soft delete)
  @Delete(':id')
  deleteBook(@Param('id', ParseUUIDPipe) id: string) {
    return this.booksService.remove(id);
  }
}
