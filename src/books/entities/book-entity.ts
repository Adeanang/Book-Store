import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from '../../categories/entities/category-entity.js';
import { Publisher } from '../../publishers/entities/publisher-entity.js';
import { BookAuthor } from '../../book_authors/entities/book-author-entity.js';
import { OrderItem } from '../../order_items/entities/order-item-entity.js';
import { DecimalTransformer } from '../../common/decimal.transformer.js';

@Entity({ name: 'books' })
export class Book {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 45, unique: true })
  isbn: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  author: string | null;

  @Column({ type: 'int', default: 0, name: 'published_year' })
  publishedYear: number;

  @Column({ type: 'boolean', default: true, name: 'is_available' })
  isAvailable: boolean;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: new DecimalTransformer(),
  })
  price: number;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ type: 'uuid', name: 'category_id', nullable: true })
  categoryId: string | null;

  @Column({ type: 'uuid', name: 'publisher_id', nullable: true })
  publisherId: string | null;

  @ManyToOne(() => Category, (category) => category.books, { nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: Relation<Category> | null;

  @ManyToOne(() => Publisher, (publisher) => publisher.books, {
    nullable: true,
  })
  @JoinColumn({ name: 'publisher_id' })
  publisher: Relation<Publisher> | null;

  @OneToMany(() => BookAuthor, (bookAuthor) => bookAuthor.book)
  bookAuthors: Relation<BookAuthor[]>;

  @OneToMany(() => OrderItem, (item) => item.book)
  orderItems: Relation<OrderItem[]>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}
