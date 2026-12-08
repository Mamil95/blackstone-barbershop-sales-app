# Blackstone Barbershop — Sistem Booking, POS & Laporan Penjualan

Aplikasi web operasional **Blackstone Barbershop** (tampilan penuh responsif desktop & mobile) yang dirancang untuk kebutuhan transaksi harian pelanggan, manajemen antrean/kasir barber, rekomendasi gaya rambut berbasis bentuk wajah, serta **Laporan Penjualan** lengkap (grafik pendapatan, filter periode & metode bayar, ekspor CSV Excel, dan cetak PDF).

## Fitur Utama

- **Portal Pelanggan (Customer View)**
  - Katalog layanan barbershop dengan filter kategori, estimasi durasi, dan harga transparan.
  - Booking jadwal **In-Store** atau **Home Service** (+biaya transport Rp 25.000) dengan pengecekan slot jam barber otomatis.
  - **AI Rekomendasi Gaya Rambut**: analisis bentuk wajah (Oval, Square, Round, Diamond) lengkap dengan persentase kecocokan gaya dan penerapan langsung ke form booking.
  - Checkout & E-Receipt dengan metode `QRIS`, `Bank Transfer VA`, `E-Wallet`, `Tunai (Cash)`, dan `COD`.

- **Portal Kasir / Barber & Admin**
  - **Antrean Order & Kasir Walk-In (POS)**: catat transaksi datang langsung di toko atau perbarui progres pesanan (`Menunggu Bayar` -> `Dijadwalkan` -> `Dalam Perjalanan` -> `Tiba / Dikerjakan` -> `Selesai`).
  - **Manajemen Jadwal Barber**: buka/tutup slot jam barber per tanggal.
  - **Laporan Penjualan (Sales Report)**:
    - Ringkasan KPI (Total Omzet, Pendapatan Bersih, Transaksi Selesai, Rata-rata Order).
    - Grafik Tren Omzet Harian & Breakdown per Layanan / Metode Pembayaran.
    - Filter rentang tanggal, metode pembayaran, tipe layanan, barber, serta pencarian nama/kode order.
    - **Export CSV** (format UTF-8 BOM siap buka di Microsoft Excel) & **Cetak Laporan PDF** (`@media print` rapi).

## Menjalankan Secara Lokal

Cukup sajikan folder ini menggunakan static HTTP server apa saja, misalnya:

```bash
npx serve .
```

Atau langsung deploy ke **Vercel** (gratis, tanpa konfigurasi build tambahan karena sudah dilengkapi `vercel.json`).
