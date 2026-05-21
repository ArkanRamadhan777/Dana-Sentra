# Buku Panduan Dana Sentra

## Identitas Aplikasi

**Dana Sentra** adalah aplikasi koperasi simpan pinjam berbasis web untuk membantu pengelolaan anggota, simpanan, pinjaman, angsuran, laporan, SHU, dan pengaturan koperasi.

Aplikasi ini terdiri dari:

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: MySQL
- **Autentikasi**: JWT
- **Role pengguna**: admin, pengurus, bendahara, anggota

## Fitur Utama

1. **Landing Page**
   - Halaman awal publik untuk memperkenalkan Dana Sentra.
   - Tombol masuk dan daftar akun.
   - Ringkasan manfaat sistem koperasi.

2. **Autentikasi**
   - Login pengguna.
   - Registrasi akun baru.
   - Penyimpanan sesi menggunakan token JWT.

3. **Dashboard**
   - Ringkasan anggota aktif.
   - Total simpanan.
   - Total pinjaman aktif.
   - Estimasi SHU.
   - Aktivitas keuangan terbaru.
   - Target penagihan bulan berjalan.

4. **Data Anggota**
   - Tambah anggota koperasi.
   - Edit data anggota.
   - Lihat detail anggota.
   - Aktifkan atau nonaktifkan anggota.
   - Nomor anggota dibuat otomatis, contoh: `DS-0001`.

5. **Simpanan**
   - Mencatat simpanan pokok.
   - Mencatat simpanan wajib.
   - Mencatat simpanan sukarela.
   - Mencatat penarikan simpanan.
   - Melihat riwayat transaksi simpanan.

6. **Pinjaman**
   - Simulasi pinjaman.
   - Pengajuan pinjaman.
   - Persetujuan pinjaman oleh pengurus.
   - Penolakan pinjaman dengan alasan.
   - Pencairan pinjaman oleh bendahara.
   - Jadwal angsuran otomatis setelah pencairan.
   - Pelunasan dipercepat.

7. **Angsuran**
   - Melihat daftar angsuran.
   - Memproses pembayaran angsuran.
   - Mencatat denda keterlambatan.
   - Status angsuran: belum bayar, sebagian, lunas, telat.

8. **SHU**
   - Menghitung pembagian Sisa Hasil Usaha.
   - Melihat bagian SHU per anggota.
   - Menandai SHU sebagai sudah dibagikan.

9. **Laporan**
   - Laporan anggota.
   - Laporan simpanan.
   - Laporan pinjaman.
   - Laporan angsuran.
   - Ringkasan keuangan koperasi.

10. **Pengaturan**
    - Mengatur minimal masa keanggotaan untuk pinjaman.
    - Mengatur batas maksimal pinjaman.
    - Mengatur denda keterlambatan.
    - Mengatur nominal simpanan pokok dan wajib.

## Hak Akses Role

| Role | Hak Akses |
| --- | --- |
| Admin | Akses penuh ke semua fitur, termasuk pengaturan sistem |
| Pengurus | Kelola anggota, setujui/tolak pinjaman, lihat laporan |
| Bendahara | Kelola simpanan, pencairan pinjaman, pembayaran angsuran, laporan |
| Anggota | Melihat dashboard pribadi, simpanan, pinjaman, angsuran, dan SHU sendiri |

## Akun Demo

Setelah menjalankan `database/schema.sql`, sistem menyediakan akun awal berikut.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@danasentra.com` | `password123` |
| Pengurus | `pengurus@danasentra.com` | `password123` |
| Bendahara | `bendahara@danasentra.com` | `password123` |
| Anggota | `budi@gmail.com` | `password123` |
| Anggota | `siti@gmail.com` | `password123` |

Catatan: untuk penggunaan nyata, segera ganti password akun demo dan ubah `JWT_SECRET` pada file environment backend.

## Persiapan Instalasi

Pastikan perangkat sudah memiliki:

- Node.js
- npm
- MySQL atau MariaDB
- Browser modern seperti Chrome, Edge, atau Firefox

## Struktur Folder

```text
Dana Sentra/
├── backend/
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── utils/
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js
└── database/
    └── schema.sql
```

## Cara Menjalankan Database

1. Buka MySQL.
2. Jalankan file:

```text
database/schema.sql
```

3. Database yang dibuat:

```text
dana_sentra_db
```

4. Tabel utama yang tersedia:

- `users`
- `members`
- `savings_accounts`
- `savings_transactions`
- `loans`
- `loan_installments`
- `loan_payments`
- `penalties`
- `guarantors`
- `shu_distributions`
- `cooperative_settings`
- `audit_logs`

## Konfigurasi Backend

Masuk ke folder backend:

```bash
cd backend
```

Contoh isi file `.env`:

```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=dana_sentra_db
JWT_SECRET=ganti_dengan_secret_yang_aman
JWT_EXPIRES_IN=24h
```

Jalankan backend:

```bash
npm run dev
```

Jika berhasil, backend berjalan di:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

## Konfigurasi Frontend

Masuk ke folder frontend:

```bash
cd frontend
```

Jalankan frontend:

```bash
npm run dev
```

Secara default konfigurasi Vite memakai port:

```text
http://localhost:3000
```

Jika frontend dijalankan pada port lain, lihat alamat yang muncul di terminal.

## Alur Penggunaan Aplikasi

### 1. Masuk ke Aplikasi

1. Buka landing page.
2. Klik **Masuk**.
3. Masukkan email dan password.
4. Sistem akan mengarahkan pengguna ke dashboard sesuai role.

### 2. Menambahkan Anggota

Role yang dapat melakukan: admin, pengurus.

Langkah:

1. Masuk sebagai admin atau pengurus.
2. Buka menu **Data Anggota**.
3. Klik tambah anggota.
4. Isi nama lengkap, NIK, alamat, nomor HP, email, tanggal bergabung, dan status.
5. Simpan data.
6. Sistem otomatis membuat nomor anggota dan rekening simpanan.

### 3. Mencatat Simpanan

Role yang dapat melakukan: admin, bendahara, pengurus sesuai akses fitur.

Langkah:

1. Buka menu **Simpanan**.
2. Pilih anggota.
3. Pilih jenis transaksi: setoran atau penarikan.
4. Pilih jenis simpanan: pokok, wajib, atau sukarela.
5. Isi nominal, tanggal, dan catatan.
6. Simpan transaksi.

### 4. Mengajukan Pinjaman

Role yang dapat melakukan: admin, bendahara, anggota.

Langkah:

1. Buka menu **Pinjaman**.
2. Klik pengajuan pinjaman.
3. Pilih anggota.
4. Isi jumlah pinjaman, tenor, bunga, penjamin, dan tujuan pinjaman.
5. Kirim pengajuan.
6. Status awal pinjaman menjadi `pending`.

Syarat pengajuan:

- Anggota harus aktif.
- Anggota tidak boleh memiliki pinjaman aktif lain.
- Masa keanggotaan harus memenuhi pengaturan minimal.
- Jumlah pinjaman tidak boleh melebihi batas maksimal sistem.

### 5. Menyetujui atau Menolak Pinjaman

Role yang dapat melakukan: admin, pengurus.

Langkah persetujuan:

1. Buka menu **Pinjaman**.
2. Pilih pinjaman berstatus `pending`.
3. Klik setujui.
4. Status pinjaman berubah menjadi `approved`.

Langkah penolakan:

1. Buka detail pinjaman.
2. Klik tolak.
3. Isi alasan penolakan.
4. Status berubah menjadi `rejected`.

### 6. Mencairkan Pinjaman

Role yang dapat melakukan: admin, bendahara.

Langkah:

1. Buka pinjaman berstatus `approved`.
2. Klik cairkan.
3. Sistem mengubah status menjadi `disbursed`.
4. Sistem membuat jadwal angsuran otomatis sesuai tenor.

### 7. Membayar Angsuran

Role yang dapat melakukan: admin, bendahara.

Langkah:

1. Buka menu **Angsuran**.
2. Pilih angsuran anggota.
3. Isi jumlah pembayaran, tanggal, metode, dan catatan.
4. Simpan pembayaran.
5. Status angsuran diperbarui otomatis.

### 8. Pelunasan Dipercepat

Role yang dapat melakukan: admin, bendahara.

Langkah:

1. Buka detail pinjaman aktif.
2. Pilih preview pelunasan dipercepat.
3. Sistem menghitung sisa pokok, bunga berjalan, denda, dan biaya pelunasan.
4. Konfirmasi pembayaran.
5. Status pinjaman berubah menjadi `completed`.

### 9. Melihat Laporan

Role yang dapat melakukan: admin, pengurus, bendahara.

Langkah:

1. Buka menu **Laporan Koperasi**.
2. Pilih jenis laporan.
3. Sesuaikan filter tanggal atau status jika tersedia.
4. Gunakan laporan sebagai rekap operasional koperasi.

### 10. Mengatur Sistem

Role yang dapat melakukan: admin.

Menu pengaturan berisi:

- Minimal bulan keanggotaan untuk pinjaman.
- Kelipatan pinjaman dari simpanan.
- Batas pinjaman tetap.
- Denda keterlambatan.
- Denda pelunasan dipercepat.
- Simpanan pokok.
- Simpanan wajib.

## Status Penting dalam Sistem

### Status Anggota

| Status | Keterangan |
| --- | --- |
| aktif | Anggota dapat melakukan transaksi |
| nonaktif | Anggota dibatasi dari aktivitas tertentu |

### Status Pinjaman

| Status | Keterangan |
| --- | --- |
| pending | Pengajuan menunggu persetujuan |
| approved | Pinjaman disetujui dan siap dicairkan |
| rejected | Pinjaman ditolak |
| disbursed | Pinjaman sudah dicairkan |
| completed | Pinjaman sudah lunas |
| defaulted | Pinjaman bermasalah atau gagal bayar |

### Status Angsuran

| Status | Keterangan |
| --- | --- |
| belum_bayar | Angsuran belum dibayar |
| sebagian | Angsuran dibayar sebagian |
| lunas | Angsuran sudah lunas |
| telat | Angsuran melewati jatuh tempo |

## Rumus Pinjaman

Sistem menggunakan bunga flat bulanan.

```text
Pokok per bulan = jumlah pinjaman / tenor
Bunga per bulan = jumlah pinjaman x persentase bunga
Angsuran per bulan = pokok per bulan + bunga per bulan
Total bayar = angsuran per bulan x tenor
```

Contoh:

```text
Pinjaman = Rp 1.200.000
Tenor = 12 bulan
Bunga = 1,5% per bulan

Pokok per bulan = Rp 100.000
Bunga per bulan = Rp 18.000
Angsuran per bulan = Rp 118.000
Total bayar = Rp 1.416.000
```

## Pengaturan Awal Sistem

Nilai awal dari database:

| Pengaturan | Nilai Awal |
| --- | --- |
| Minimal bulan anggota untuk pinjaman | 1 bulan |
| Kelipatan maksimal pinjaman | 3x dari simpanan pokok + wajib |
| Batas maksimal pinjaman tetap | Rp 5.000.000 |
| Denda keterlambatan flat | Rp 2.000 per hari |
| Denda persentase bulanan | 1% |
| Simpanan pokok | Rp 50.000 |
| Simpanan wajib | Rp 10.000 per bulan |

## Keamanan dan Catatan Penting

1. Ganti password akun demo sebelum sistem digunakan sungguhan.
2. Jangan gunakan `JWT_SECRET` bawaan untuk produksi.
3. Batasi CORS backend ke domain frontend resmi saat produksi.
4. Backup database secara berkala.
5. Pastikan hanya admin yang dapat mengubah pengaturan koperasi.
6. Audit log menyimpan riwayat aktivitas penting pengguna.

## Troubleshooting

### Backend gagal jalan karena database

Periksa:

- MySQL sudah aktif.
- Database `dana_sentra_db` sudah dibuat.
- Isi `.env` sesuai username dan password MySQL.
- Port MySQL benar, biasanya `3306`.

### Frontend gagal memanggil API

Periksa:

- Backend berjalan di `http://localhost:5000`.
- Proxy Vite di `frontend/vite.config.js` mengarah ke backend.
- Token login belum kedaluwarsa.

### Tidak bisa login

Periksa:

- Database sudah diisi dari `schema.sql`.
- Email dan password benar.
- Password akun demo adalah `password123`.

### Port sudah digunakan

Gunakan port lain:

```bash
npm run dev -- --port 3001
```

### PowerShell menolak `npm`

Jika muncul pesan script execution policy, gunakan:

```bash
npm.cmd run dev
```

atau:

```bash
npm.cmd run build
```

## Build Produksi

Untuk membuat versi produksi frontend:

```bash
cd frontend
npm run build
```

Hasil build berada di:

```text
frontend/dist
```

Untuk menjalankan backend produksi:

```bash
cd backend
npm start
```

## Penutup

Buku panduan ini menjelaskan cara instalasi, konfigurasi, dan penggunaan utama aplikasi Dana Sentra. Gunakan dokumen ini sebagai pegangan admin, pengurus, bendahara, dan anggota saat mengoperasikan sistem koperasi simpan pinjam.
