'use client';
import * as admin from 'firebase-admin';

// ID Proyek Firebase Anda
const projectId = 'studio-4504437334-70b89';

// Periksa apakah aplikasi Firebase Admin telah diinisialisasi.
if (!admin.apps.length) {
  // Jika tidak, inisialisasi aplikasi.
  try {
    admin.initializeApp({
      projectId: projectId,
    });
  } catch (e) {
    console.log(
      'initializeApp gagal, mungkin karena berjalan di klien. Ini tidak masalah.'
    );
  }
}

// Ekspor instance Auth dan Firestore dari admin SDK untuk digunakan di seluruh backend Anda.
export const adminAuth = admin.auth();
export const adminDb = admin.firestore();
