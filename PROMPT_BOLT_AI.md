# Prompt Perintah untuk Bolt AI: Pembuatan Aplikasi Mobile Coffee Shop (Flutter)

## Ringkasan Proyek

Anda akan bertindak sebagai pengembang aplikasi mobile ahli yang bertugas membuat versi mobile (Android & iOS) dari aplikasi web manajemen coffee shop yang sudah ada. **Tujuan utamanya adalah aplikasi mobile ini harus terhubung dan berinteraksi dengan database Cloud Firestore yang sama persis** dengan aplikasi web yang sudah ada. Arsitektur data, koleksi, dan skema harus tetap konsisten.

## Teknologi yang Digunakan

*   **Framework:** Flutter (menggunakan versi stabil terbaru).
*   **Manajemen State:** Riverpod atau Bloc (pilih salah satu dan konsisten).
*   **Database:** Cloud Firestore (menggunakan package `cloud_firestore`).
*   **Autentikasi:** Firebase Authentication (menggunakan package `firebase_auth`).
*   **Penyimpanan File:** Firebase Storage (menggunakan package `firebase_storage`).
*   **Styling:** Material 3, dengan UI yang bersih, modern, dan intuitif untuk perangkat mobile.

---

## Konteks & Aset yang Ada

Anda diberikan akses ke struktur proyek dari aplikasi web yang sudah ada. File-file berikut sangat penting sebagai referensi untuk memastikan konsistensi data:

1.  **`docs/backend.json`**: Ini adalah **sumber kebenaran** untuk struktur data Anda. File ini mendefinisikan semua entitas (seperti `User`, `Tenant`, `Branch`, `Order`, `MenuItem`, dll.) dan struktur koleksi di Firestore. **Patuhi skema ini dengan ketat.**
2.  **`firestore.rules`**: File ini berisi aturan keamanan untuk Firestore. Aplikasi mobile Anda harus beroperasi sesuai dengan batasan yang ditetapkan dalam aturan ini.
3.  **`storage.rules`**: File ini berisi aturan keamanan untuk Firebase Storage, terutama untuk unggah gambar.
4.  **`firebase.json`**: Konfigurasi umum Firebase.
5.  **Firebase Project Info**: Aplikasi mobile HARUS terhubung ke project Firebase yang sama dengan aplikasi web. Gunakan konfigurasi Firebase yang ada untuk membuat file `firebase_options.dart` menggunakan FlutterFire CLI.

---

## Fitur-Fitur yang Harus Diimplementasikan

Replikasi fungsionalitas inti dari aplikasi web ke dalam antarmuka mobile yang dioptimalkan.

### 1. Autentikasi Pengguna
*   **Halaman Login:** Form untuk email dan kata sandi. Tampilkan pesan error yang sesuai (misalnya, "Email atau kata sandi salah").
*   **Halaman Signup (Owner):** Form pendaftaran untuk pemilik bisnis baru, yang akan membuat `Tenant` dan `Branch` utama secara otomatis, sama seperti alur web.
*   **Lupa Kata Sandi:** Fungsionalitas untuk mengirim email reset kata sandi.
*   **Manajemen Sesi:** Pengguna harus tetap masuk setelah menutup aplikasi. Saat aplikasi dibuka kembali, arahkan pengguna ke halaman yang sesuai (Dasbor jika sudah login, Login jika belum).

### 2. Navigasi Utama
*   Gunakan `BottomNavigationBar` atau `Drawer` untuk navigasi utama.
*   **Branch Switcher:** Sediakan cara yang mudah bagi pengguna (terutama `owner` atau `admin`) untuk berpindah antar cabang yang mereka miliki aksesnya. Data yang ditampilkan di seluruh aplikasi harus diperbarui sesuai dengan cabang yang aktif.

### 3. Dasbor (Halaman Utama)
*   Tampilkan ringkasan statistik performa cabang yang aktif secara *real-time*.
*   **Kartu Statistik:** Pendapatan hari ini, jumlah pelanggan, dll.
*   **Grafik Penjualan:** Grafik sederhana yang menunjukkan tren penjualan mingguan.
*   **Status Meja:** Tampilan grid yang menunjukkan status meja (Kosong, Terisi, dll.) secara visual.

### 4. Point of Sale (POS) / Kasir
*   Antarmuka yang dioptimalkan untuk perangkat mobile/tablet.
*   **Grid Menu:** Tampilkan item menu dalam grid dengan gambar. Tambahkan fungsi pencarian dan filter berdasarkan kategori.
*   **Keranjang Pesanan:** Daftar item yang dipesan, dengan kemampuan untuk menambah/mengurangi jumlah atau menghapus item.
*   **Proses Pembayaran:** Pilih nama pelanggan, meja (atau bawa pulang), dan metode pembayaran (Cash, Card, QRIS). Setelah pembayaran, pesanan harus dikirim ke Firestore.

### 5. Kitchen Display System (KDS)
*   Halaman yang menampilkan kartu pesanan aktif secara *real-time*.
*   Pesanan baru harus muncul secara otomatis (dengan efek visual/suara jika memungkinkan).
*   Sediakan tombol untuk mengubah status pesanan dari "Menunggu" -> "Dimasak" -> "Selesai".

### 6. Manajemen (CRUD - Create, Read, Update, Delete)
Buat halaman terpisah untuk mengelola entitas berikut, sesuai dengan hak akses peran pengguna (`owner` atau `admin`):

*   **Menu:**
    *   Lihat semua item menu.
    *   Form untuk menambah/mengedit item menu (termasuk unggah gambar ke Firebase Storage).
    *   Kelola kategori menu.
*   **Inventaris:**
    *   Lihat daftar semua bahan baku, stok saat ini, dan status (misalnya, "Stok Rendah").
    *   Form untuk "Restock" yang akan memperbarui jumlah stok dan membuat catatan pengeluaran.
    *   Form untuk menambah bahan baku baru.
*   **Resep:**
    *   Kelola resep yang menautkan item menu ke bahan-bahan di inventaris.
*   **Tim (HRD):**
    *   Lihat daftar anggota tim.
    *   Undang pengguna baru melalui email dengan menetapkan peran dan akses cabang.
    *   Edit peran dan akses cabang pengguna yang sudah ada.
*   **Pengaturan Cabang & Meja:**
    *   Form untuk menambah/mengedit cabang.
    *   Form untuk menambah/mengedit meja untuk cabang yang aktif.

### 7. Pengaturan Profil
*   Halaman bagi pengguna untuk mengubah nama tampilan dan kata sandi mereka.

## Instruksi Implementasi Teknis

*   **Struktur Proyek Flutter:** Gunakan struktur direktori yang logis, misalnya memisahkan `data` (repository, provider), `presentation` (halaman/widget), dan `models`.
*   **Interaksi Firestore:** Semua query (baca/tulis) harus menggunakan package `cloud_firestore` dan sesuai dengan skema di `backend.json` dan aturan di `firestore.rules`. Gunakan `StreamBuilder` atau `FutureBuilder` untuk menampilkan data secara reaktif.
*   **Error Handling:** Tangani error koneksi, error izin dari Firebase, dan validasi form dengan memberikan feedback yang jelas kepada pengguna melalui `Snackbar` atau dialog.
*   **UI/UX:** Fokus pada pengalaman pengguna mobile. Gunakan widget seperti `Card`, `ListView`, `GridView`, `FloatingActionButton`, dan `Dialog` untuk menciptakan antarmuka yang modern dan mudah digunakan. Pastikan aplikasi responsif untuk berbagai ukuran layar (ponsel dan tablet).
*   **Unggah Gambar:** Saat mengunggah gambar (misalnya untuk item menu atau foto profil), pastikan untuk mengompres gambar di sisi klien sebelum mengunggah ke Firebase Storage untuk menghemat data dan ruang penyimpanan. Path penyimpanan harus mengikuti aturan di `storage.rules`.

Dengan mengikuti panduan ini, Anda akan dapat membuat aplikasi mobile yang kuat dan berfungsi penuh sebagai pendamping dari aplikasi web yang sudah ada.
