import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import Joi from 'joi';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { LogMiddlewareMiddleware } from './log-middleware/log-middleware.middleware.js';
import { AuthModule } from './auth/auth.module.js';
import { BooksModule } from './books/books.module.js';
import { BookAuthorsModule } from './book_authors/book_authors.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { PublishersModule } from './publishers/publishers.module.js';
import { AuthorsModule } from './authors/authors.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { CustomerAddressesModule } from './customer_addresses/customer_addresses.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { OrderItemsModule } from './order_items/order_items.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ShipmentsModule } from './shipments/shipments.module.js';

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

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),
        NODE_ENV: Joi.string()
          .valid('development', 'staging', 'production')
          .default('development'),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_DATABASE: Joi.string().default('postgres'),
        DB_SSL: Joi.boolean().default(true),
      }),
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.getOrThrow<string>('DB_HOST'),
        port: config.getOrThrow<number>('DB_PORT'),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_DATABASE'),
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
        ],
        // Supabase mewajibkan SSL
        ssl: config.get<boolean>('DB_SSL')
          ? { rejectUnauthorized: false }
          : false,
        // tabel dibuat/disamakan otomatis dari entity (hanya saat development)
        synchronize: config.get<string>('NODE_ENV') === 'development',
      }),
    }),

    AuthModule,
    BooksModule,
    BookAuthorsModule,
    CategoriesModule,
    PublishersModule,
    AuthorsModule,
    CustomersModule,
    CustomerAddressesModule,
    OrdersModule,
    OrderItemsModule,
    PaymentsModule,
    ShipmentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LogMiddlewareMiddleware).forRoutes('*');
  }
}
