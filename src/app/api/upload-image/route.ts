
import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';
import { initializeApp, getApps, App, applicationDefault } from 'firebase-admin/app';

export const config = {
  api: {
    bodyParser: false,
  },
};

// Inisialisasi Firebase Admin SDK yang andal
let app: App;
if (!getApps().length) {
  app = initializeApp({
    credential: applicationDefault(),
  });
} else {
  app = getApps()[0];
}

const adminAuth = getAuth(app);
const adminStorage = getStorage(app).bucket();

export async function POST(req: NextRequest) {
  try {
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

    // Make the file public to get a predictable URL
    await storageFile.makePublic();

    // Construct the public URL manually
    const downloadURL = `https://storage.googleapis.com/${adminStorage.name}/${path}`;

    // 6. Kembalikan URL
    return NextResponse.json({ downloadURL });
    
  } catch (error: any) {
    console.error('Terjadi galat fatal di API unggah gambar:', error);

    // Tangani semua galat dengan aman dan kembalikan JSON
    const errorMessage = error.message || 'Terjadi kesalahan tidak diketahui di server.';
    let statusCode = 500;

    if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
      statusCode = 401;
    }

    return NextResponse.json({ message: errorMessage }, { status: statusCode });
  }
}
