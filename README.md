# BookStore API

BookStore API adalah backend untuk aplikasi toko buku yang menyediakan layanan pengelolaan buku, penulis, pelanggan, pesanan, pembayaran, dan pengiriman.

Project ini dikembangkan menggunakan NestJS, TypeORM, PostgreSQL, dan TypeScript.

## Fitur Utama

- Mengelola data buku, penulis, kategori, dan penerbit.
- Pencarian dan filter buku.
- Mengelola data pelanggan dan alamat.
- Membuat pesanan dengan beberapa item sekaligus.
- Mengatur stok buku secara otomatis saat transaksi.
- Mengelola pembayaran dan pengiriman.
- Membatalkan pesanan dan mengembalikan stok.
- Validasi data menggunakan DTO.
- Logging aktivitas request.
- Pengujian menggunakan Vitest.

## Teknologi

- Node.js
- NestJS
- TypeScript
- TypeORM
- PostgreSQL
- Vitest
- Docker

## Instalasi

1. Clone repository dan masuk ke folder project.
2. Install dependency:

```bash
npm install
```

3. Salin file `.env.example` menjadi `.env`.
4. Sesuaikan konfigurasi database pada file `.env`.
5. Jalankan PostgreSQL menggunakan Docker:

```bash
docker compose up -d postgres
```

6. Jalankan aplikasi:

```bash
npm run start:dev
```

API dapat diakses melalui:

`http://localhost:3000`

## Menjalankan Docker

Untuk menjalankan aplikasi beserta database:

```bash
docker compose up --build
```

## Daftar Perintah

| Perintah | Fungsi |
|---|---|
| `npm run start` | Menjalankan aplikasi |
| `npm run start:dev` | Mode pengembangan |
| `npm run start:prod` | Mode production |
| `npm run build` | Build project |
| `npm run lint` | Memeriksa kode |
| `npm run format` | Merapikan kode |
| `npm test` | Menjalankan unit test |
| `npm run test:e2e` | Menjalankan E2E test |

## Endpoint API

| Modul | Endpoint |
|---|---|
| Auth | `/auth` |
| Buku | `/books` |
| Penulis | `/authors` |
| Kategori | `/categories` |
| Penerbit | `/publishers` |
| Relasi Buku-Penulis | `/book-authors` |
| Pelanggan | `/customers` |
| Alamat | `/customer-addresses` |
| Pesanan | `/orders` |
| Item Pesanan | `/order-items` |
| Pembayaran | `/payments` |
| Pengiriman | `/shipments` |

Setiap modul menyediakan endpoint sesuai kebutuhan, seperti GET, POST, PATCH, PUT, dan DELETE.

## Pengelolaan Transaksi

Proses checkout menggunakan database transaction dan locking untuk menjaga konsistensi stok. Jika transaksi gagal, perubahan akan dibatalkan secara otomatis.

Status pesanan, pembayaran, dan pengiriman juga saling terhubung.

## Pengujian

Jalankan perintah berikut untuk menguji aplikasi:

```bash
npm test
```

Untuk memeriksa hasil build:

```bash
npm run build
```

## Catatan

Modul autentikasi masih menggunakan penyimpanan sementara (in-memory) dan belum menggunakan autentikasi JWT secara menyeluruh.

## Lisensi

Project ini dibuat untuk keperluan pembelajaran dan pengembangan.