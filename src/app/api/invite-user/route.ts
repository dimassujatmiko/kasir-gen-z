
import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { UserRole } from '@/lib/types';
import { headers } from 'next/headers';
import { z } from 'zod';
import { doc, getDoc } from 'firebase/firestore';

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"]),
  branchIds: z.array(z.string()).nonempty(),
});

export async function POST(req: NextRequest) {
  try {
    const headersList = headers();
    const idToken = headersList.get('Authorization')?.split('Bearer ')[1];
    
    if (!idToken) {
      return NextResponse.json({ message: 'Otentikasi diperlukan' }, { status: 401 });
    }

    // Verifikasi token ID dari pengguna yang melakukan permintaan (inviter)
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const inviterUid = decodedToken.uid;

    const inviterDocRef = doc(adminDb, 'users', inviterUid);
    const inviterDoc = await getDoc(inviterDocRef);

    if (!inviterDoc.exists() || inviterDoc.data()?.role !== 'owner') {
        return NextResponse.json({ message: 'Hanya pemilik yang dapat mengundang pengguna baru.' }, { status: 403 });
    }
    
    const inviterData = inviterDoc.data();
    const tenantId = inviterData.tenant_id;

    if (!tenantId) {
        return NextResponse.json({ message: 'Tenant ID tidak ditemukan untuk pengundang.' }, { status: 400 });
    }

    const body = await req.json();
    const parsedBody = inviteSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json({ message: 'Input tidak valid', errors: parsedBody.error.errors }, { status: 400 });
    }

    const { email, role, branchIds } = parsedBody.data;
    const temporaryPassword = Math.random().toString(36).slice(-8);

    // 1. Buat pengguna baru di Firebase Authentication
    const userRecord = await adminAuth.createUser({
      email,
      password: temporaryPassword,
      emailVerified: false,
      displayName: email.split('@')[0], // Nama tampilan sementara
    });

    // 2. Simpan detail pengguna di Firestore
    const userDocRef = doc(adminDb, 'users', userRecord.uid);
    await userDocRef.set({
      name: userRecord.displayName, // Pengguna dapat memperbaruinya nanti
      email,
      role,
      tenant_id: tenantId,
      branch_ids: branchIds,
      avatarUrl: `https://picsum.photos/seed/${userRecord.uid}/100/100`, // Avatar placeholder
    });
    
    // 3. Kirim email reset password untuk memungkinkan pengguna baru mengatur password mereka
    // (Firebase menangani pengiriman email ini)
    await adminAuth.generatePasswordResetLink(email);

    return NextResponse.json({ message: 'Pengguna berhasil diundang.', uid: userRecord.uid }, { status: 201 });
  } catch (error: any) {
    console.error('Gagal mengundang pengguna:', error);
    
    let errorMessage = 'Terjadi kesalahan internal server.';
    if (error.code === 'auth/email-already-exists') {
        errorMessage = 'Email ini sudah terdaftar.';
    }

    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
