
import { NextRequest, NextResponse } from 'next/server';
import admin from 'firebase-admin';
import { getStorage } from 'firebase-admin/storage';

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  try {
    // --- Validasi dan Inisialisasi Firebase Admin yang Aman ---
    const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

    // 1. Periksa apakah environment variables ada SEBELUM digunakan
    if (!serviceAccountKey) {
      throw new Error('Kesalahan Kritis Server: Environment variable FIREBASE_SERVICE_ACCOUNT_KEY tidak diatur.');
    }
    if (!storageBucket) {
        throw new Error('Kesalahan Kritis Server: Environment variable NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET tidak diatur.');
    }

    // 2. Lakukan inisialisasi hanya jika belum ada
    if (!admin.apps.length) {
      const serviceAccount = JSON.parse(serviceAccountKey);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        storageBucket: storageBucket,
      });
    }
    const adminAuth = admin.auth();
    const adminStorage = getStorage().bucket();
    // ----------------------------------------------------------------------

    // 3. Verifikasi Token Autentikasi Pengguna
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Token otorisasi tidak ada.' }, { status: 401 });
    }
    const idToken = authorization.split('Bearer ')[1];
    await adminAuth.verifyIdToken(idToken);

    // 4. Parse Form Data
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const path = formData.get('path') as string | null;

    if (!file || !path) {
      return NextResponse.json({ message: 'File atau path tidak ditemukan dalam request.' }, { status: 400 });
    }

    // 5. Proses dan Unggah File
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const storageFile = adminStorage.file(path);
    await storageFile.save(fileBuffer, {
      metadata: {
        contentType: file.type,
      },
    });
    await storageFile.makePublic();
    const downloadURL = storageFile.publicUrl();

    // 6. Kembalikan URL
    return NextResponse.json({ downloadURL });
    
  } catch (error: any) {
    console.error('Terjadi galat fatal di API unggah gambar:', error);

    // Tangani semua galat dengan aman dan kembalikan JSON
    const errorMessage = error.message || 'Terjadi kesalahan tidak diketahui di server.';
    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
