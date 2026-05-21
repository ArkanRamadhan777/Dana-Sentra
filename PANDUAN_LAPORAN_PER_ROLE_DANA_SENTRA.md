# Panduan Laporan Per Role Dana Sentra

Dokumen ini menjelaskan alur penggunaan laporan Dana Sentra dari awal sampai akhir berdasarkan role pengguna. Bagian screenshot sudah disiapkan sebagai placeholder agar bisa diisi setelah aplikasi dijalankan.

## Daftar Isi

1. Tujuan Dokumen
2. Ringkasan Role dan Akses Laporan
3. Persiapan Sebelum Membuat Laporan
4. Alur Umum dari Awal
5. Panduan Role Admin
6. Panduan Role Pengurus
7. Panduan Role Bendahara
8. Panduan Role Anggota
9. Jenis Laporan Koperasi
10. Panduan Pengambilan Screenshot
11. Checklist Kelengkapan Laporan

## 1. Tujuan Dokumen

Panduan ini dibuat untuk membantu pengguna memahami:

- Cara masuk ke aplikasi Dana Sentra.
- Menu laporan apa saja yang tersedia untuk setiap role.
- Langkah membuat laporan dari awal.
- Cara membaca hasil laporan.
- Cara mengunduh laporan dalam format CSV.
- Bagian mana saja yang perlu diberi screenshot dalam dokumentasi.

## 2. Ringkasan Role dan Akses Laporan

| Role | Akses Menu Laporan Koperasi | Akses Data |
| --- | --- | --- |
| Admin | Ya | Semua data koperasi |
| Pengurus | Ya | Semua data operasional koperasi |
| Bendahara | Ya | Semua data transaksi dan keuangan koperasi |
| Anggota | Tidak | Data pribadi anggota sendiri |

Catatan:

- Menu **Laporan Koperasi** hanya tersedia untuk admin, pengurus, dan bendahara.
- Role anggota tetap bisa melihat informasi seperti laporan pribadi melalui menu **Dashboard**, **Simpanan**, **Pinjaman**, **Angsuran**, dan **Sisa Hasil Usaha**.

## 3. Persiapan Sebelum Membuat Laporan

Pastikan aplikasi sudah berjalan:

1. Database MySQL sudah dibuat dari file `database/schema.sql`.
2. Backend berjalan di `http://localhost:5000`.
3. Frontend berjalan di `http://localhost:3000` atau port yang muncul di terminal.
4. Pengguna sudah memiliki akun sesuai role.

Akun demo:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@danasentra.com` | `password123` |
| Pengurus | `pengurus@danasentra.com` | `password123` |
| Bendahara | `bendahara@danasentra.com` | `password123` |
| Anggota | `budi@gmail.com` | `password123` |
| Anggota | `siti@gmail.com` | `password123` |

## 4. Alur Umum dari Awal

### Langkah 1: Buka Landing Page

1. Buka browser.
2. Masuk ke alamat frontend.
3. Halaman awal Dana Sentra akan tampil.
4. Klik tombol **Masuk**.

Screenshot:

![Screenshot 01 - Landing Page](screenshots/laporan-per-role/01-landing-page.png)

### Langkah 2: Login ke Sistem

1. Masukkan email sesuai role.
2. Masukkan password.
3. Klik **Masuk Sekarang**.
4. Sistem akan mengarahkan pengguna ke dashboard.

Screenshot:

![Screenshot 02 - Halaman Login](screenshots/laporan-per-role/02-login.png)

### Langkah 3: Masuk ke Dashboard

1. Setelah login berhasil, dashboard akan menampilkan ringkasan sesuai role.
2. Perhatikan menu di sidebar kiri.
3. Menu yang tampil berbeda mengikuti role pengguna.

Screenshot:

![Screenshot 03 - Dashboard](screenshots/laporan-per-role/03-dashboard.png)

## 5. Panduan Role Admin

Admin memiliki akses paling lengkap. Admin dapat melihat laporan koperasi, mengelola data, dan membuka pengaturan sistem.

### Alur Laporan Admin

1. Login sebagai admin.
2. Buka menu **Laporan Koperasi**.
3. Pilih jenis laporan.
4. Atur filter tanggal.
5. Atur filter tambahan jika diperlukan.
6. Klik **Tampilkan Laporan**.
7. Periksa tabel hasil laporan.
8. Klik **Unduh CSV** jika ingin mengunduh laporan.

Screenshot menu laporan admin:

![Screenshot 04 - Menu Laporan Admin](screenshots/laporan-per-role/04-admin-menu-laporan.png)

### Contoh: Admin Membuat Laporan Simpanan

1. Pilih tab **Laporan Simpanan**.
2. Isi **Dari Tanggal**.
3. Isi **Sampai Tanggal**.
4. Pilih jenis simpanan jika ingin memfilter:
   - Pokok
   - Wajib
   - Sukarela
5. Pilih tipe transaksi jika ingin memfilter:
   - Setoran
   - Penarikan
6. Klik **Tampilkan Laporan**.
7. Data yang muncul berisi tanggal, nomor anggota, nama anggota, jenis simpanan, tipe transaksi, nominal, keterangan, dan operator.

Screenshot filter laporan simpanan:

![Screenshot 05 - Admin Filter Laporan Simpanan](screenshots/laporan-per-role/05-admin-filter-simpanan.png)

Screenshot hasil laporan simpanan:

![Screenshot 06 - Admin Hasil Laporan Simpanan](screenshots/laporan-per-role/06-admin-hasil-simpanan.png)

### Contoh: Admin Mengunduh CSV

1. Pastikan data laporan sudah muncul.
2. Klik tombol **Unduh CSV**.
3. File akan terunduh dengan nama seperti `Laporan_savings_DanaSentra.csv`.
4. Buka file tersebut menggunakan Excel, Google Sheets, atau aplikasi spreadsheet lain.

Screenshot tombol unduh CSV:

![Screenshot 07 - Admin Unduh CSV](screenshots/laporan-per-role/07-admin-unduh-csv.png)

## 6. Panduan Role Pengurus

Pengurus berfokus pada pengelolaan anggota, persetujuan pinjaman, dan pemantauan laporan operasional koperasi.

### Alur Laporan Pengurus

1. Login sebagai pengurus.
2. Buka menu **Laporan Koperasi**.
3. Gunakan laporan untuk meninjau aktivitas simpanan, pinjaman, pembayaran, dan denda.
4. Jika diperlukan, buka menu **Data Anggota** atau **Pinjaman** untuk tindak lanjut.

Screenshot menu pengurus:

![Screenshot 08 - Menu Pengurus](screenshots/laporan-per-role/08-pengurus-menu.png)

### Contoh: Pengurus Membuat Laporan Pinjaman

1. Pilih tab **Laporan Pinjaman**.
2. Isi rentang tanggal pengajuan.
3. Pilih status pinjaman jika diperlukan:
   - Menunggu
   - Disetujui
   - Berjalan
   - Lunas
   - Ditolak
4. Klik **Tampilkan Laporan**.
5. Baca kolom laporan:
   - Tanggal pengajuan
   - Nomor anggota
   - Nama anggota
   - Pokok pinjaman
   - Tenor
   - Angsuran per bulan
   - Status
   - Operator

Screenshot filter laporan pinjaman:

![Screenshot 09 - Pengurus Filter Laporan Pinjaman](screenshots/laporan-per-role/09-pengurus-filter-pinjaman.png)

Screenshot hasil laporan pinjaman:

![Screenshot 10 - Pengurus Hasil Laporan Pinjaman](screenshots/laporan-per-role/10-pengurus-hasil-pinjaman.png)

### Kapan Pengurus Menggunakan Laporan Pinjaman

Pengurus dapat memakai laporan pinjaman untuk:

- Melihat daftar pengajuan yang masih menunggu.
- Mengecek pinjaman yang sudah disetujui.
- Memantau pinjaman yang berjalan.
- Meninjau pinjaman yang ditolak beserta statusnya.
- Menyiapkan bahan rapat pengurus koperasi.

## 7. Panduan Role Bendahara

Bendahara berfokus pada transaksi uang masuk, uang keluar, pencairan pinjaman, pembayaran angsuran, dan denda.

### Alur Laporan Bendahara

1. Login sebagai bendahara.
2. Buka menu **Laporan Koperasi**.
3. Pilih laporan sesuai kebutuhan keuangan.
4. Gunakan filter tanggal untuk periode pembukuan.
5. Tampilkan laporan.
6. Unduh CSV jika dibutuhkan untuk arsip.

Screenshot menu bendahara:

![Screenshot 11 - Menu Bendahara](screenshots/laporan-per-role/11-bendahara-menu.png)

### Contoh: Bendahara Membuat Laporan Pembayaran

1. Pilih tab **Laporan Pembayaran**.
2. Isi tanggal awal dan tanggal akhir.
3. Pilih metode pembayaran jika diperlukan:
   - Tunai
   - Transfer
   - Debit / EDC
4. Klik **Tampilkan Laporan**.
5. Data yang tampil meliputi tanggal bayar, nomor anggota, nama anggota, angsuran ke, nominal bayar, denda bayar, metode, dan operator.

Screenshot filter laporan pembayaran:

![Screenshot 12 - Bendahara Filter Laporan Pembayaran](screenshots/laporan-per-role/12-bendahara-filter-pembayaran.png)

Screenshot hasil laporan pembayaran:

![Screenshot 13 - Bendahara Hasil Laporan Pembayaran](screenshots/laporan-per-role/13-bendahara-hasil-pembayaran.png)

### Contoh: Bendahara Membuat Laporan Denda

1. Pilih tab **Laporan Denda**.
2. Isi rentang tanggal perhitungan denda.
3. Pilih status denda:
   - Belum Dibayar
   - Sudah Dibayar
4. Klik **Tampilkan Laporan**.
5. Periksa anggota yang memiliki denda dan jumlah hari keterlambatan.

Screenshot filter laporan denda:

![Screenshot 14 - Bendahara Filter Laporan Denda](screenshots/laporan-per-role/14-bendahara-filter-denda.png)

Screenshot hasil laporan denda:

![Screenshot 15 - Bendahara Hasil Laporan Denda](screenshots/laporan-per-role/15-bendahara-hasil-denda.png)

### Kapan Bendahara Menggunakan Laporan

Bendahara dapat memakai laporan untuk:

- Rekap setoran simpanan.
- Rekap penarikan simpanan.
- Rekap pembayaran angsuran.
- Rekap denda keterlambatan.
- Membuat laporan kas bulanan koperasi.
- Mencocokkan data aplikasi dengan kas fisik atau rekening bank.

## 8. Panduan Role Anggota

Role anggota tidak memiliki menu **Laporan Koperasi**. Anggota hanya dapat melihat data pribadi yang terhubung dengan akun miliknya.

### Alur Laporan Pribadi Anggota

1. Login sebagai anggota.
2. Buka dashboard.
3. Lihat ringkasan status keanggotaan, simpanan, pinjaman aktif, dan SHU.
4. Buka menu sesuai kebutuhan:
   - **Simpanan** untuk melihat data simpanan pribadi.
   - **Pinjaman** untuk melihat pengajuan dan pinjaman pribadi.
   - **Angsuran** untuk melihat kewajiban angsuran pribadi.
   - **Sisa Hasil Usaha** untuk melihat pembagian SHU pribadi.

Screenshot dashboard anggota:

![Screenshot 16 - Dashboard Anggota](screenshots/laporan-per-role/16-anggota-dashboard.png)

### Contoh: Anggota Melihat Simpanan Pribadi

1. Login sebagai anggota.
2. Buka menu **Simpanan**.
3. Periksa saldo simpanan.
4. Lihat riwayat transaksi jika tersedia.

Screenshot simpanan anggota:

![Screenshot 17 - Simpanan Anggota](screenshots/laporan-per-role/17-anggota-simpanan.png)

### Contoh: Anggota Melihat Pinjaman Pribadi

1. Buka menu **Pinjaman**.
2. Lihat daftar pinjaman pribadi.
3. Buka detail pinjaman untuk melihat status dan jadwal.

Screenshot pinjaman anggota:

![Screenshot 18 - Pinjaman Anggota](screenshots/laporan-per-role/18-anggota-pinjaman.png)

### Contoh: Anggota Melihat Angsuran Pribadi

1. Buka menu **Angsuran**.
2. Periksa angsuran yang belum dibayar, sebagian, lunas, atau telat.
3. Gunakan informasi ini untuk mengetahui kewajiban pembayaran.

Screenshot angsuran anggota:

![Screenshot 19 - Angsuran Anggota](screenshots/laporan-per-role/19-anggota-angsuran.png)

## 9. Jenis Laporan Koperasi

Menu **Laporan Koperasi** memiliki empat jenis laporan.

### 9.1 Laporan Simpanan

Digunakan untuk melihat transaksi simpanan anggota.

Filter tersedia:

- Dari tanggal
- Sampai tanggal
- Jenis simpanan
- Tipe transaksi

Kolom utama:

- Tanggal
- Nomor anggota
- Nama anggota
- Jenis simpanan
- Tipe transaksi
- Nominal
- Keterangan
- Operator

### 9.2 Laporan Pinjaman

Digunakan untuk melihat data pinjaman koperasi.

Filter tersedia:

- Dari tanggal
- Sampai tanggal
- Status pinjaman

Kolom utama:

- Tanggal pengajuan
- Nomor anggota
- Nama anggota
- Pokok pinjaman
- Tenor
- Angsuran per bulan
- Status
- Operator

### 9.3 Laporan Pembayaran

Digunakan untuk melihat transaksi pembayaran angsuran.

Filter tersedia:

- Dari tanggal
- Sampai tanggal
- Metode pembayaran

Kolom utama:

- Tanggal bayar
- Nomor anggota
- Nama anggota
- Angsuran ke
- Nominal bayar
- Denda bayar
- Metode
- Operator

### 9.4 Laporan Denda

Digunakan untuk melihat denda keterlambatan.

Filter tersedia:

- Dari tanggal
- Sampai tanggal
- Status denda

Kolom utama:

- Tanggal hitung
- Nomor anggota
- Nama anggota
- ID pinjaman
- Angsuran ke
- Jatuh tempo
- Hari telat
- Total denda
- Status

## 10. Panduan Pengambilan Screenshot

Gunakan folder berikut untuk menyimpan screenshot:

```text
screenshots/laporan-per-role/
```

Format nama file yang disarankan:

```text
01-landing-page.png
02-login.png
03-dashboard.png
04-admin-menu-laporan.png
05-admin-filter-simpanan.png
06-admin-hasil-simpanan.png
07-admin-unduh-csv.png
08-pengurus-menu.png
09-pengurus-filter-pinjaman.png
10-pengurus-hasil-pinjaman.png
11-bendahara-menu.png
12-bendahara-filter-pembayaran.png
13-bendahara-hasil-pembayaran.png
14-bendahara-filter-denda.png
15-bendahara-hasil-denda.png
16-anggota-dashboard.png
17-anggota-simpanan.png
18-anggota-pinjaman.png
19-anggota-angsuran.png
```

Cara mengambil screenshot di Windows:

1. Buka halaman yang ingin didokumentasikan.
2. Tekan `Windows + Shift + S`.
3. Pilih area layar.
4. Simpan gambar ke folder `screenshots/laporan-per-role/`.
5. Pastikan nama file sama dengan nama yang dipakai di dokumen ini.

## 11. Checklist Kelengkapan Laporan

Gunakan checklist berikut sebelum panduan dikumpulkan atau dicetak.

| No | Item | Status |
| --- | --- | --- |
| 1 | Screenshot landing page tersedia | Belum |
| 2 | Screenshot login tersedia | Belum |
| 3 | Screenshot dashboard tersedia | Belum |
| 4 | Screenshot menu laporan admin tersedia | Belum |
| 5 | Screenshot laporan simpanan admin tersedia | Belum |
| 6 | Screenshot laporan pinjaman pengurus tersedia | Belum |
| 7 | Screenshot laporan pembayaran bendahara tersedia | Belum |
| 8 | Screenshot laporan denda bendahara tersedia | Belum |
| 9 | Screenshot dashboard anggota tersedia | Belum |
| 10 | Screenshot simpanan, pinjaman, dan angsuran anggota tersedia | Belum |
| 11 | File CSV hasil unduhan laporan sudah diuji | Belum |
| 12 | Panduan sudah dibaca ulang | Belum |

## Penutup

Panduan ini menjelaskan alur laporan Dana Sentra berdasarkan role pengguna. Admin, pengurus, dan bendahara menggunakan menu **Laporan Koperasi**, sedangkan anggota menggunakan halaman pribadi untuk melihat informasi keuangan miliknya sendiri.
