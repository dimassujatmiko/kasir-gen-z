# Analisis Estimasi Biaya Firebase untuk Aplikasi Coffee Shop Anda

Dokumen ini memberikan analisis dan perkiraan biaya penggunaan Firebase saat aplikasi Anda berkembang. Perkiraan ini didasarkan pada struktur aplikasi saat ini dan mensimulasikan skenario dengan **10 tenant**, di mana setiap tenant memiliki beberapa cabang dan staf yang aktif.

**Penting:** Ini adalah **estimasi**, bukan kutipan harga pasti. Biaya aktual akan sangat bergantung pada aktivitas pengguna nyata (jumlah pesanan, frekuensi pembaruan, jumlah pengguna simultan, dll.).

---

## 1. Ringkasan Layanan Firebase yang Digunakan & Model Harganya

Aplikasi Anda saat ini menggunakan layanan Firebase berikut, yang menjadi dasar perhitungan biaya:

1.  **Cloud Firestore (Database):**
    *   **Model Harga:** *Pay-as-you-go* berdasarkan penggunaan.
    *   **Faktor Biaya Utama:**
        *   **Operasi Baca (Reads):** Setiap kali dokumen diambil dari database.
        *   **Operasi Tulis (Writes):** Setiap kali dokumen dibuat atau diperbarui.
        *   **Operasi Hapus (Deletes):** Setiap kali dokumen dihapus.
        *   **Penyimpanan (Storage):** Jumlah total data yang disimpan (biasanya biaya ini relatif kecil).
    *   **Konteks Aplikasi:** Ini akan menjadi **pendorong biaya terbesar** Anda. Listener real-time (`onSnapshot`) yang membuat aplikasi terasa hidup juga merupakan sumber utama operasi baca.

2.  **Firebase Authentication (Manajemen Pengguna):**
    *   **Model Harga:** Sebagian besar **gratis** untuk kebutuhan Anda saat ini.
    *   **Batas Gratis:** Hingga 50.000 Pengguna Aktif Bulanan (MAU).
    *   **Konteks Aplikasi:** Biaya otentikasi kemungkinan akan tetap nol untuk waktu yang sangat lama.

3.  **Cloud Storage for Firebase (Penyimpanan File):**
    *   **Model Harga:** Berdasarkan jumlah data yang disimpan (GB), data yang diunduh (GB), dan jumlah operasi unggah/unduh.
    *   **Konteks Aplikasi:** Digunakan untuk menyimpan gambar (foto profil, gambar hero cabang, gambar item menu). Biayanya biasanya lebih rendah daripada Firestore, tetapi akan meningkat seiring jumlah gambar yang Anda simpan.

4.  **Cloud Functions (via API Routes di Next.js):**
    *   **Model Harga:** Berdasarkan jumlah pemanggilan (invocations), waktu komputasi, dan sumber daya yang dialokasikan.
    *   **Konteks Aplikasi:** Setiap panggilan ke *endpoint* API Anda (misalnya, `/api/admin/delete-user`, `/api/invite-user`) dihitung sebagai satu pemanggilan fungsi.
    *   **Batas Gratis:** Tingkat gratis yang sangat besar (jutaan pemanggilan per bulan) kemungkinan akan mencakup kebutuhan Anda untuk waktu yang lama.

---

## 2. Analisis Biaya per Fitur & Skenario

Mari kita pecah bagaimana fitur aplikasi saat ini berkontribusi pada biaya dalam skenario **10 tenant, masing-masing dengan 5 cabang aktif dan rata-rata 10 staf per cabang (Total ~500 pengguna staf)**.

### Operasi Baca (Reads) - PENDORONG BIAYA UTAMA

Operasi baca adalah "pajak" yang Anda bayar untuk data *real-time*. Semakin banyak pengguna yang online dan melihat data yang sering berubah, semakin tinggi biaya baca Anda.

| Halaman / Fitur | Pemicu Baca | Perkiraan Beban (dengan 500 staf aktif) |
| :--- | :--- | :--- |
| **Dasbor** | Membuka halaman, `onSnapshot` untuk pesanan & meja. | **Tinggi.** Setiap staf yang membuka dasbor akan membaca data pesanan dan meja untuk cabang mereka secara *real-time*. |
| **Tampilan Dapur** | Membuka halaman, `onSnapshot` untuk pesanan baru. | **Sangat Tinggi.** Ini adalah *listener* yang paling aktif. Setiap pesanan baru akan memicu pembaruan ke semua layar dapur yang terbuka. |
| **Halaman Kasir** | Memuat item menu, kategori, dan meja. | **Sedang.** Terjadi saat halaman dimuat. Tidak seintens *listener real-time*, tetapi tetap signifikan jika banyak kasir yang aktif. |
| **Halaman Pesanan** | Membuka halaman, `onSnapshot` untuk semua pesanan. | **Tinggi.** Mirip dengan dasbor, tetapi berpotensi membaca lebih banyak data historis. |
| **Inventaris** | Membuka halaman, `onSnapshot` untuk bahan baku. | **Sedang hingga Tinggi.** Tergantung pada seberapa sering staf memeriksa stok. |
| **Manajemen Tim** | Memuat daftar pengguna untuk tenant. | **Rendah hingga Sedang.** Hanya terjadi saat halaman dibuka. |

**Kesimpulan Biaya Baca:** Dengan 500 staf yang secara konstan melihat dasbor, pesanan, dan inventaris, Anda akan memiliki **beban baca latar belakang yang signifikan dan berkelanjutan** bahkan sebelum pelanggan pertama datang.

### Operasi Tulis (Writes) - Terikat pada Aktivitas Bisnis

Operasi tulis terjadi sebagai respons terhadap tindakan pengguna. Biaya ini akan berbanding lurus dengan seberapa sibuk semua *coffee shop* tersebut.

| Aksi Pengguna | Dokumen yang Dibuat/Diubah | Dampak Biaya |
| :--- | :--- | :--- |
| **Pendaftaran Owner Baru** | 1 Dokumen `Tenant`, 1 Dokumen `User`, 1 Dokumen `Branch`. | **Rendah.** Hanya terjadi sekali per pendaftaran tenant. |
| **Membuat Pesanan** | 1 Dokumen `Order`, ~3 Dokumen `OrderItem` (rata-rata), ~3 Dokumen `StockMovement`. | **Sangat Tinggi.** **Ini adalah sumber utama biaya tulis Anda.** Satu pesanan dapat dengan mudah menghasilkan 5-10 operasi tulis. |
| **Memperbarui Status Pesanan** | 1 `update` pada Dokumen `Order`. | **Sedang.** Terjadi untuk setiap pesanan (Mulai masak -> Selesai). |
| **Menambah Item Menu** | 1 Dokumen `MenuItem`. | **Rendah.** Terjadi sesekali. |
| **Restock Bahan Baku** | 1 `update` pada Dokumen `Ingredient`, 1 Dokumen `Expense`, 1 Dokumen `StockMovement`. | **Sedang.** Tergantung pada frekuensi pembelian stok. |

**Kesimpulan Biaya Tulis:** Jika 10 tenant Anda secara kolektif memproses **1000 pesanan per hari**, Anda dapat mengestimasikan sekitar **5.000 - 10.000 operasi tulis per hari** hanya dari aktivitas pesanan.

---

## 3. Strategi Pengendalian Biaya di Masa Depan

Struktur saat ini sudah cukup baik untuk memulai, tetapi saat Anda berkembang, pertimbangkan hal berikut:

1.  **Kurangi Listener Real-time yang Tidak Perlu:** Tinjau kembali halaman mana yang *benar-benar* memerlukan data *live*. Mungkin beberapa halaman (seperti laporan historis) bisa beralih menggunakan `getDocs()` (baca sekali) daripada `onSnapshot()` (baca terus-menerus).
2.  **Gunakan Query yang Lebih Spesifik:** Pastikan semua query Anda se-spesifik mungkin. Membaca 10 dokumen yang relevan jauh lebih murah daripada membaca 1000 dokumen lalu memfilternya di sisi klien.
3.  **Debouncing & Throttling:** Untuk fitur yang memicu banyak pembaruan (misalnya, input pencarian), gunakan teknik *debouncing* untuk mengurangi jumlah query yang tidak perlu.
4.  **Caching Data:** Untuk data yang jarang berubah (seperti daftar kategori atau profil pengguna), pertimbangkan untuk menyimpannya di *cache* sisi klien untuk mengurangi pembacaan berulang.
5.  **Firebase Budget Alerts:** **Langkah pertama dan terpenting:** Siapkan *budget alert* di Google Cloud Console untuk proyek Firebase Anda. Anda akan diberi tahu melalui email jika biaya Anda mendekati ambang batas yang Anda tetapkan, sehingga tidak akan ada tagihan yang mengejutkan.

Semoga analisis ini memberikan gambaran yang lebih jelas tentang bagaimana biaya Anda dapat terbentuk di masa depan