
import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { headers } from 'next/headers';
import { z } from 'zod';

const deleteSchema = z.object({
  userId: z.string().nonempty(),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate and authorize the request
    const headersList = headers();
    const idToken = headersList.get('Authorization')?.split('Bearer ')[1];
    
    if (!idToken) {
      return NextResponse.json({ message: 'Otentikasi diperlukan' }, { status: 401 });
    }

    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const deleterUid = decodedToken.uid;

    const deleterDocRef = adminDb.collection('users').doc(deleterUid);
    const deleterDoc = await deleterDocRef.get();

    if (!deleterDoc.exists() || deleterDoc.data()?.role !== 'owner') {
        return NextResponse.json({ message: 'Hanya pemilik yang dapat menghapus pengguna.' }, { status: 403 });
    }

    // 2. Parse and validate the request body
    const body = await req.json();
    const parsedBody = deleteSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json({ message: 'Input tidak valid', errors: parsedBody.error.errors }, { status: 400 });
    }
    
    const { userId } = parsedBody.data;

    if (userId === deleterUid) {
      return NextResponse.json({ message: 'Anda tidak dapat menghapus akun Anda sendiri.' }, { status: 400 });
    }

    // 3. Delete user from Firebase Authentication
    await adminAuth.deleteUser(userId);

    // 4. Delete user document from Firestore
    await adminDb.collection('users').doc(userId).delete();

    return NextResponse.json({ message: 'Pengguna berhasil dihapus.' }, { status: 200 });

  } catch (error: any) {
    console.error('Gagal menghapus pengguna:', error);
    
    let errorMessage = 'Terjadi kesalahan internal server.';
    if (error.code === 'auth/user-not-found') {
        errorMessage = 'Pengguna tidak ditemukan di sistem autentikasi.';
        // Attempt to cleanup Firestore doc just in case
        try {
            const body = await req.json();
            if (body.userId) {
                await adminDb.collection('users').doc(body.userId).delete();
            }
        } catch (cleanupError) {
             console.error('Gagal membersihkan dokumen Firestore setelah pengguna tidak ditemukan di Auth:', cleanupError);
        }
    } else if (error.message) {
        errorMessage = error.message;
    }

    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
