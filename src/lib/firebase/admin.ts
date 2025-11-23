
import * as admin from 'firebase-admin';

// Periksa apakah aplikasi Firebase Admin sudah diinisialisasi
if (!admin.apps.length) {
  // Jika tidak, inisialisasi aplikasi.
  // Kredensial akan diambil secara otomatis dari lingkungan runtime
  // (misalnya, variabel lingkungan GOOGLE_APPLICATION_CREDENTIALS di Vercel atau Cloud Run).
  admin.initializeApp();
}

// Ekspor instance Auth dan Firestore dari admin SDK untuk digunakan di seluruh backend Anda.
export const adminAuth = admin.auth();
export const adminDb = admin.firestore();
