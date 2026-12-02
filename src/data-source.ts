import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Author } from './authors/entities/author-entity.js';
import { Book } from './books/entities/book-entity.js';
import { BookAuthor } from './book_authors/entities/book-author-entity.js';
import { Category } from './categories/entities/category-entity.js';
import { Customer } from './customers/entities/customer-entity.js';
import { CustomerAddress } from './customer_addresses/entities/customer-addresses-entity.js';
import { Order } from './orders/entities/order-entity.js';
import { OrderItem } from './order_items/entities/order-item-entity.js';
import { Payment } from './payments/entities/payment-entity.js';
import { Publisher } from './publishers/entities/publisher-entity.js';
import { Shipment } from './shipments/entities/shipment-entity.js';
import { UserEntity } from './users/entities/users.entity.js';

try {
  process.loadEnvFile?.();
} catch {
  // .env opsional saat environment variables sudah diset langsung
}

const useSsl = (process.env.DB_SSL ?? 'false').toLowerCase() === 'true';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'supersecretpassword',
  database: process.env.DB_DATABASE ?? 'harkat_bookstore',
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  entities: [
    Author,
    Book,
    BookAuthor,
    Category,
    Customer,
    CustomerAddress,
    Order,
    OrderItem,
    Payment,
    Publisher,
    Shipment,
    UserEntity,
  ],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
