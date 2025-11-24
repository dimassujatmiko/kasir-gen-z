
import { NextRequest, NextResponse } from 'next/server';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase-admin/storage';
import { initializeApp, getApps, App, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { IncomingForm } from 'formidable';
import fs from 'fs/promises';

// Inisialisasi Firebase Admin SDK
let app: App;
if (!getApps().length) {
  app = initializeApp({
    credential: applicationDefault(),
    storageBucket: 'studio-4504437334-70b89.appspot.com',
  });
} else {
  app = getApps()[0];
}

const adminStorage = getStorage(app);
const adminAuth = getAuth(app);

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  try {
    // 1. Verifikasi Token Autentikasi Pengguna
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Token otorisasi tidak ada.' }, { status: 401 });
    }
    const idToken = authorization.split('Bearer ')[1];
    await adminAuth.verifyIdToken(idToken);

    // 2. Parse Form Data (termasuk file)
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const path = formData.get('path') as string | null;

    if (!file || !path) {
      return NextResponse.json({ message: 'File atau path tidak ditemukan dalam request.' }, { status: 400 });
    }

    // 3. Baca file ke dalam buffer
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    
    // 4. Unggah ke Firebase Storage
    const storageRef = ref(adminStorage, path);
    await uploadBytes(storageRef, fileBuffer, {
      contentType: file.type,
    });

    // 5. Dapatkan URL unduhan
    const downloadURL = await getDownloadURL(storageRef);

    // 6. Kembalikan URL ke klien
    return NextResponse.json({ downloadURL });
    
  } catch (error: any) {
    console.error('Error in image upload API:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
        return NextResponse.json({ message: 'Token tidak valid atau kedaluwarsa.' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Terjadi kesalahan pada server saat mengunggah gambar.', error: error.message }, { status: 500 });
  }
}
