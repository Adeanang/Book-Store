# Panduan Konsep dan Implementasi ACID — Harkat BookStore API

Dokumen ini menjelaskan bagaimana transaksi database dan prinsip **ACID** (*Atomicity, Consistency, Isolation, Durability*) diterapkan pada alur e-commerce Harkat BookStore API menggunakan NestJS, TypeORM, dan PostgreSQL.

---

## 1. Ringkasan Prinsip ACID di Proyek Ini

| Prinsip | Implementasi di Kode |
| --- | --- |
| **Atomicity** | Seluruh proses checkout (`OrdersService.create`), pembatalan pesanan (`OrdersService.updateStatus`), perubahan item (`OrderItemsService`), serta sinkronisasi pembayaran (`PaymentService`) dan pengiriman (`ShipmentService`) dibungkus dalam `DataSource.transaction(async (manager) => { ... })`. Jika salah satu langkah gagal (stok kurang, buku tidak ada, status tidak valid), seluruh perubahan di-rollback otomatis. |
| **Consistency** | Validasi status transisi (`pending -> paid -> processing -> shipped -> completed`), pengecekan stok `>= quantity`, penolakan duplikat buku dalam satu pesanan, penolakan hapus item terakhir, serta constraint database (`UNIQUE`, `FOREIGN KEY`, `NOT NULL`). |
| **Isolation** | Penguncian baris (*row-level lock*) menggunakan `lock: { mode: 'pessimistic_write' }` (`SELECT ... FOR UPDATE` di PostgreSQL) mencegah dua transaksi membaca dan mengurangi stok terakhir secara bersamaan (*race condition / lost update*). |
| **Durability** | Setelah `transaction` selesai tanpa error, PostgreSQL melakukan `COMMIT` ke Write-Ahead Log (WAL) sehingga data pesanan, snapshot harga, pengurangan stok, dan status pembayaran tetap tersimpan meskipun server restart. |

---

## 2. Lokasi Implementasi Utama

- `src/orders/orders.service.ts` — checkout multi-item, pengurutan lock `bookId`, snapshot harga, rollback otomatis, dan pengembalian stok saat pembatalan.
- `src/order_items/order_items.service.ts` — tambah/ubah/hapus item pada pesanan `pending` (belum ada pembayaran) dengan penyesuaian stok atomik dan hitung ulang `totalAmount`.
- `src/payments/payments.service.ts` — validasi transisi status pembayaran dan sinkronisasi `order.status` menjadi `paid`.
- `src/shipments/shipments.service.ts` — validasi resi pengiriman dan sinkronisasi `order.status` (`processing -> shipped -> completed`, atau revert ke `paid` saat shipment `pending` dihapus).

---

## 3. Pessimistic Locking (`SELECT ... FOR UPDATE`) vs Atomic Update

Pada saat dua pembeli melakukan checkout buku yang sama dengan `stock = 1` secara bersamaan:

1. Transaksi A dan B sama-sama memanggil:
   ```ts
   const book = await manager.findOne(Book, {
     where: { id: line.bookId },
     lock: { mode: 'pessimistic_write' },
   });
   ```
2. PostgreSQL mengeksekusi `SELECT ... FROM books WHERE id = $1 FOR UPDATE`.
3. Transaksi A memperoleh *row lock* terlebih dahulu, memeriksa `book.stock >= quantity`, mengurangi `book.stock -= quantity`, lalu `COMMIT`.
4. Transaksi B menunggu hingga lock dilepas oleh A. Setelah A `COMMIT`, B membaca nilai `stock` terbaru (`0`), gagal pada validasi `book.stock < line.quantity`, dan melempar `BadRequestException` sehingga transaksi B di-rollback.
5. Hasilnya: stok tidak pernah menjadi minus dan tidak terjadi *overselling*.

### Pola Alternatif dengan `QueryRunner`

Jika membutuhkan kontrol manual atas `isolationLevel` (misalnya `SERIALIZABLE` atau `REPEATABLE READ`), TypeORM menyediakan `QueryRunner`:

```ts
const queryRunner = this.dataSource.createQueryRunner();
await queryRunner.connect();
await queryRunner.startTransaction('REPEATABLE READ');

try {
  // operasi dengan queryRunner.manager
  await queryRunner.commitTransaction();
} catch (err) {
  await queryRunner.rollbackTransaction();
  throw err;
} finally {
  await queryRunner.release();
}
```

`this.dataSource.transaction(...)` pada NestJS + TypeORM secara internal membungkus siklus `connect -> startTransaction -> commitTransaction / rollbackTransaction -> release` dengan tingkat isolasi default PostgreSQL (`READ COMMITTED`).

---

## 4. Pencegahan Deadlock

Deadlock dapat terjadi ketika:
- Transaksi 1 mengunci **Buku A** lalu meminta **Buku B**.
- Transaksi 2 mengunci **Buku B** lalu meminta **Buku A**.

Untuk mencegah siklus tunggu (*circular wait*), `OrdersService.create` mengurutkan item berdasarkan `bookId` sebelum melakukan `pessimistic_write` lock:

```ts
const sortedItems = [...dto.items].sort((a, b) =>
  a.bookId.localeCompare(b.bookId),
);
```

Dengan urutan penguncian yang deterministik, seluruh transaksi mengakuisisi lock dalam urutan yang sama sehingga risiko deadlock antar item checkout dapat dihilangkan.

---

## 5. Sinkronisasi Lintas Modul dalam Transaksi

Setiap perubahan status pembayaran dan pengiriman memperbarui `orders.status` di dalam transaksi yang sama:

- `POST /payments` (status `paid`) atau `PATCH /payments/:id/status` -> `paid`:
  - Memastikan `order.status === 'pending'`, mengunci baris `orders`, menandai `payment.paidAt`, dan mengubah `order.status = 'paid'`.
- `POST /shipments`:
  - Memastikan `order.status === 'paid'`, membuat pengiriman `pending`, dan mengubah `order.status = 'processing'`.
- `PATCH /shipments/:id/status` -> `shipped`:
  - Memastikan `trackingNumber` terisi, mengisi `shippedAt`, dan mengubah `order.status = 'shipped'`.
- `PATCH /shipments/:id/status` -> `delivered`:
  - Mengisi `deliveredAt` dan mengubah `order.status = 'completed'`.
- `DELETE /shipments/:id` (hanya saat `pending`):
  - Menghapus pengiriman dan mengembalikan `order.status` dari `processing` ke `paid`.

---

## 6. Skenario Pengujian

1. **Rollback Multi-Item**: Kirim `POST /orders` dengan 2 buku; buku pertama stok cukup, buku kedua stok kurang (atau tidak ditemukan). Pastikan respons `400`/`404` dan stok buku pertama **tidak berkurang**.
2. **Pembelian Bersamaan (Concurrency)**: Siapkan buku dengan `stock = 1`, jalankan dua request `POST /orders` secara paralel (`Promise.all`). Hanya 1 pesanan yang berhasil (`201`), sisanya gagal (`400`), dan stok akhir tepat `0`.
3. **Pembatalan Pesanan**: Buat pesanan untuk `quantity = 2`, lalu `PATCH /orders/:id/status` dengan `{ "status": "cancelled" }`. Pastikan stok buku kembali bertambah `2`. Pesanan yang sudah `shipped` harus ditolak saat dibatalkan.
4. **Manajemen Item Pending**: Tambah/ubah/hapus item lewat `/order-items` saat pesanan masih `pending` dan belum ada pembayaran; pastikan `orders.totalAmount` dan `books.stock` selalu sinkron, dan menghapus item terakhir ditolak (`400`).
