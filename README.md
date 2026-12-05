# WarungKu POS

Aplikasi kasir (Point of Sale) untuk warung yang berjalan sepenuhnya di browser — tanpa server, tanpa instalasi. Cukup buka situsnya, scan barcode, dan jualan.

**Live demo:** https://dimzxzzx07.github.io/warung-pos/

## Fitur

### Kasir (POS)
- **Scan barcode kamera** — mendukung EAN-13, UPC-A/E, EAN-8, dan Code 128 (html5-qrcode)
- Input barcode manual (keyboard wedge / scanner USB pun jalan)
- Produk tidak terdaftar? Ada tombol langsung "Daftarkan produk ini"
- Keranjang: ubah jumlah, hapus, kosongkan; stok dijaga tidak bisa oversell
- Tombol **Bayar** membuka modal metode pembayaran

### Metode Pembayaran
| Metode | Alur |
| --- | --- |
| **Cash** | Input uang diterima + tombol cepat (uang pas / pecahan), kembalian dihitung otomatis |
| **Debit / Kredit** | Alur **NFC**: tombol "Aktifkan NFC & Tap Kartu" (Web NFC) atau "Mode Simulasi Tap" di perangkat tanpa NFC; struk mencatat kode otorisasi |
| **QRIS** | QR dibuat dari payload berformat QRIS asli (EMVCo TLV + CRC16-CCITT) lewat **DANA Gapura**; tombol **Cek Status Pembayaran** (polling manual + otomatis tiap 5 detik) |

> **Mode Demo vs Produksi:** Tanpa konfigurasi, QRIS berjalan di mode demo (pembayaran disimulasikan lunas ±15 detik). Untuk QRIS asli, isi konfigurasi proxy DANA Gapura di halaman **Pengaturan** — private key merchant harus tetap di server (Lihat kontrak endpoint di `lib/gapura.ts`).

### Struk Digital & Printer Bluetooth
- Struk digital bergaya kertas thermal, bisa dicetak ulang dari Riwayat
- **Cetak via Printer Mini Bluetooth** — perintah ESC/POS lewat Web Bluetooth (Chrome/Edge, HTTPS), auto-deteksi service printer umum (0x18F0, 0xFF00, 0xFFE0, ...), dukungan kertas 58 mm (32 kolom) & 80 mm (48 kolom)
- Alternatif **Cetak / PDF** (window.print)

### Manajemen Produk
- Scan barcode untuk mendaftarkan produk + validasi checksum EAN-13/UPC
- Foto produk (dikompres otomatis), harga, deskripsi, stok, tanggal ditambahkan
- **Stok otomatis berkurang** setiap pembayaran berhasil; kartu stok menipis di Dashboard

### Laporan & Dashboard
- Dashboard: penghasilan hari ini, penghasilan total, **rata-rata harian**, transaksi terakhir, peringatan stok menipis
- Grafik (Chart.js): **bar, column, line, pie, doughnut, scatter plot, area** dengan rentang 7/14/30 hari
- Riwayat transaksi lengkap dengan filter metode pembayaran

## Teknologi

- Next.js 16 (static export), React 19, Tailwind CSS 4
- html5-qrcode (kamera), Chart.js + react-chartjs-2, qrcode, idb-keyval (IndexedDB)
- Web Bluetooth API (ESC/POS), Web NFC API
- Semua data tersimpan **lokal di perangkat** (IndexedDB) — privat dan tanpa biaya server

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:3000
```

Build untuk GitHub Pages:

```bash
NEXT_PUBLIC_BASE_PATH=/warung-pos npm run build   # hasil statis di folder out/
```

## Catatan penting

- Kamera, Web Bluetooth, dan Web NFC butuh **HTTPS** (GitHub Pages sudah HTTPS) dan browser yang mendukung: kamera & Bluetooth di Chrome/Edge; NFC di Chrome Android.
- Pembayaran kartu debit/kredit via NFC di aplikasi ini adalah alur verifikasi kehadiran kartu; untuk otorisasi kartu sesungguhnya diperlukan terminal EDC / acquiring bank.
- Data demo bisa dimuat dari **Pengaturan → Isi Data Contoh** untuk melihat semua fitur dengan data 30 hari.
