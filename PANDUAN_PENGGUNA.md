# Panduan Pengguna Aplikasi Manajemen Coffee Shop

Selamat datang di aplikasi manajemen coffee shop Anda! Dokumen ini akan memandu Anda melalui fitur-fitur utama aplikasi dan cara menggunakannya secara efektif berdasarkan peran Anda.

## Daftar Isi
1.  [Peran Pengguna](#1-peran-pengguna)
2.  [Memulai](#2-memulai)
    -   [Mendaftar & Masuk](#mendaftar--masuk)
    -   [Navigasi Utama & Pindah Cabang](#navigasi-utama--pindah-cabang)
3.  [Modul Utama](#3-modul-utama)
    -   [Dashboard](#dashboard)
    -   [Kasir (Cashier)](#kasir-cashier)
    -   [Dapur (Kitchen Display)](#dapur-kitchen-display)
    -   [Manajemen Menu & Resep](#manajemen-menu--resep)
    -   [Inventaris (Inventory)](#inventaris-inventory)
    -   [Laporan Keuangan (Reports)](#laporan-keuangan-reports)
    -   [HRD (Tim & Penggajian)](#hrd-tim--penggajian)
    -   [Pengaturan (Settings)](#pengaturan-settings)

---

## 1. Peran Pengguna

Aplikasi ini memiliki beberapa peran pengguna dengan hak akses yang berbeda:

-   **Owner**: Pemilik bisnis. Memiliki akses penuh ke semua fitur, semua cabang, dan semua data. Hanya `owner` yang dapat mengelola cabang dan pengguna lain.
-   **Admin**: Administrator. Memiliki akses luas ke sebagian besar fitur operasional dan manajerial, tetapi tidak dapat mengelola cabang atau pengguna.
-   **HR (Human Resources)**: Fokus pada manajemen tim dan penggajian.
-   **Kasir**: Bertugas di halaman kasir untuk membuat dan mengelola pesanan.
-   **Barista / Waiter**: Memiliki akses ke *Kitchen Display* untuk melihat dan memproses pesanan.

---

## 2. Memulai

### Mendaftar & Masuk
-   **Pendaftaran (Signup)**: Jika Anda adalah pemilik bisnis, Anda dapat mendaftarkan akun baru dengan nama, nama bisnis, email, dan kata sandi. Cabang pertama Anda akan dibuat secara otomatis.
-   **Masuk (Login)**: Gunakan email dan kata sandi yang terdaftar untuk masuk. Jika Anda lupa kata sandi, gunakan tautan **"Forgot password?"**.

### Navigasi Utama & Pindah Cabang
-   **Sidebar**: Di sisi kiri terdapat menu navigasi utama. Menu yang muncul akan disesuaikan dengan peran Anda.
-   **Pindah Cabang (Branch Switcher)**: Di bagian atas halaman, Anda dapat dengan mudah berpindah antar cabang yang Anda miliki aksesnya. Semua data yang ditampilkan (seperti dasbor, pesanan, inventaris) akan otomatis menyesuaikan dengan cabang yang sedang aktif.

---

## 3. Modul Utama

### Dashboard
Halaman ini adalah pusat komando Anda. Di sini Anda dapat melihat ringkasan performa cabang yang aktif secara *real-time*.
-   **Statistik Harian**: Lihat pendapatan hari ini, jumlah pelanggan baru, dan nilai pesanan rata-rata.
-   **Status Meja**: Lihat status semua meja di cabang (Kosong, Menunggu, Sedang Diproses). Klik pada meja untuk melihat detail pesanan yang aktif.
-   **Grafik Penjualan Mingguan**: Pantau tren pendapatan selama 7 hari terakhir.
-   **Pesanan Tertunda**: Lihat jumlah pesanan yang masih menunggu untuk diproses oleh dapur.

### Kasir (Cashier)
*Akses: Owner, Admin, Kasir*

Ini adalah halaman untuk membuat pesanan baru.
1.  **Pilih Menu**: Klik pada gambar item menu di bagian kiri untuk menambahkannya ke pesanan. Anda dapat mencari item atau memfilternya berdasarkan kategori.
2.  **Atur Pesanan**: Di bagian kanan, Anda dapat menyesuaikan jumlah item (`+`/`-`), menghapus item (`x`), memasukkan nama pelanggan, dan memilih meja atau "Takeaway".
3.  **Proses Pembayaran**: Setelah pesanan selesai, pilih metode pembayaran (Cash, Card, QRIS) untuk mengirim pesanan ke dapur.

### Dapur (Kitchen Display)
*Akses: Owner, Admin, Barista, Waiter*

Halaman ini menampilkan semua pesanan aktif secara *real-time* untuk diproses oleh tim dapur.
1.  **Pesanan Masuk (Kuning/Menunggu)**: Pesanan baru akan muncul di sini.
2.  **Mulai Masak**: Klik tombol **"Start Cooking"**. Kartu pesanan akan berubah warna menjadi biru dan statusnya menjadi "In Progress".
3.  **Selesaikan Pesanan**: Setelah semua item siap, klik **"Mark as Completed"**. Pesanan akan hilang dari layar dapur.

### Manajemen Menu & Resep
*Akses: Owner, Admin*

-   **Menu (`/menu`)**:
    -   Lihat semua item menu yang ada di bisnis Anda.
    -   Klik **"Add Item"** untuk menambahkan menu baru. Anda bisa mengisi nama, deskripsi, harga, kategori, dan (opsional) resep.
    -   Klik **"Manage Categories"** untuk menambah atau mengedit kategori menu (misal: Kopi, Teh, Makanan Ringan).
-   **Resep (`/recipes`)**:
    -   Resep adalah "otak" dari manajemen inventaris Anda.
    -   Klik **"Add Recipe"** untuk membuat resep baru. Beri nama resep (misal: Resep Iced Latte) dan tambahkan bahan-bahan beserta takarannya (misal: Biji Kopi Arabika, 18 gram).
    -   Saat Anda membuat item menu baru, Anda bisa menautkannya ke resep yang sudah ada. Setiap kali item menu itu terjual, stok bahan baku yang sesuai akan otomatis berkurang.

### Inventaris (Inventory)
*Akses: Owner, Admin*

Kelola semua bahan baku Anda di sini untuk cabang yang aktif.
-   **Ingredient Stock**: Lihat daftar semua bahan, jumlah stok saat ini, unit, HPP per unit, dan harga beli terakhir. Jika stok berada di bawah batas minimum, akan ada label "Low".
-   **Restock**: Klik menu titik tiga (...) pada bahan baku, lalu pilih **"Restock"**. Masukkan jumlah pembelian dan total harga. Ini akan secara otomatis menambah stok dan mencatatnya sebagai pengeluaran di laporan keuangan.
-   **Add Ingredient**: Tambahkan bahan baku baru beserta informasi pembelian awalnya.
-   **Stock History**: Lihat riwayat semua pergerakan stok (masuk, penjualan, penyesuaian, dll).

### Laporan Keuangan (Reports)
*Akses: Owner, Admin*

Pusat analisis keuangan bisnis Anda.
-   **Halaman Utama Laporan**: Menampilkan ringkasan visual performa keuangan (Pendapatan, Laba Kotor, Laba Bersih) dalam rentang waktu yang bisa Anda pilih.
-   **Laporan Penjualan**: Analisis detail pendapatan, item terlaris, dan rincian transaksi.
-   **Laporan Laba & Rugi**: Hitung profitabilitas bersih setelah dikurangi HPP dan biaya operasional.
-   **Laporan HPP/COGS**: Lihat rincian biaya pokok penjualan untuk setiap item menu. Ini membantu Anda menentukan harga jual yang tepat.
-   **Laporan Pengeluaran**: Lacak semua biaya operasional di luar HPP, seperti gaji, sewa, dan utilitas.

### HRD (Tim & Penggajian)
*Akses: Owner, Admin, HR*

-   **Anggota Tim (`/team`)**: Lihat daftar semua anggota tim yang memiliki akses ke cabang yang sedang aktif.
-   **Penggajian (`/payroll`)**:
    -   Lihat daftar gaji bulanan semua karyawan di cabang aktif.
    -   Klik **"Set Salary"** untuk mengatur atau mengubah gaji seorang karyawan.
    -   Klik **"Run Payroll"** untuk menjalankan proses penggajian bulanan. Tindakan ini akan secara otomatis membuat catatan pengeluaran "Gaji" di laporan keuangan Anda.

### Pengaturan (Settings)
-   **Profil (`/settings/profile`)**:
    -   Ubah nama tampilan Anda.
    -   Ubah kata sandi akun Anda.
-   **Manajemen Pengguna (`/settings/users`)**: *(Hanya Owner)*
    -   Lihat semua pengguna di seluruh bisnis Anda.
    -   Klik **"Invite User"** untuk mengundang pengguna baru melalui email dan menetapkan peran serta akses cabang mereka.
    -   Klik "Edit" pada pengguna untuk mengubah peran atau akses cabangnya.
-   **Manajemen Cabang (`/settings/branches`)**: *(Hanya Owner)*
    -   Lihat semua cabang bisnis Anda.
    -   Klik **"Add Branch"** untuk menambahkan lokasi cabang baru.
-   **Manajemen Meja (`/tables`)**: *(Owner, Admin)*
    -   Kelola daftar meja untuk cabang yang aktif.
    -   Klik **"Add Table"** untuk menambahkan meja baru beserta kapasitasnya.
    -   Klik **"Show QR"** untuk menampilkan dan mengunduh QR Code untuk meja tersebut. Pelanggan dapat memindai kode ini untuk melihat menu publik.

---
Semoga panduan ini bermanfaat!