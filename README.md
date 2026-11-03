# BookStore E-Commerce API (NestJS + TypeORM + PostgreSQL/Supabase)

## Menjalankan
1. `npm install` (jika error peer dependency: `npm install --legacy-peer-deps`)
2. Salin `.env.example` menjadi `.env`, isi data koneksi database Supabase.
3. `npm run start:dev` — tabel dibuat otomatis dari entity (`synchronize` aktif saat `NODE_ENV=development`).

## Tabel (11)
customers, customer_addresses, categories, publishers, books, authors, book_authors,
orders, order_items, payments, shipments.

| Relasi | Jenis |
| --- | --- |
| customers → customer_addresses, customers → orders | One-to-Many |
| categories → books, publishers → books | One-to-Many |
| books ↔ authors (lewat book_authors) | Many-to-Many |
| orders → order_items, books → order_items | One-to-Many |
| orders → payments, orders → shipments | One-to-One |

## Endpoint
CRUD (`GET /x`, `GET /x/:id`, `POST /x`, `PATCH /x/:id`, `DELETE /x/:id`) untuk:
`books`, `categories`, `publishers`, `authors`, `customers`, `customer-addresses`, `payments`, `shipments`.

- `books` dan `customers` memakai soft delete (`deleted_at`).
- `POST /books` menerima `authorIds` (array UUID) untuk mengisi `book_authors`.
- `POST /orders` — body `{ customerId, items: [{ bookId, quantity }] }`. Harga dan subtotal
  disimpan sebagai snapshot di `order_items`, total dihitung otomatis, stok dikurangi (satu transaksi).
- `GET /orders`, `GET /orders/:id`
- `PATCH /orders/:id/status` — body `{ status }`; jika `cancelled`, stok dikembalikan.
