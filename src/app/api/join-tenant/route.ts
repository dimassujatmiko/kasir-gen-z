
import { getAuth } from "firebase-admin/auth";
import { getFirestore, serverTimestamp } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";
import { UserData, UserRole } from "@/lib/types";

// Inisialisasi Firebase Admin SDK dengan metode yang lebih andal
let app: App;
if (!getApps().length) {
  app = initializeApp({
    credential: applicationDefault(),
  });
} else {
  app = getApps()[0];
}

const adminAuth = getAuth(app);
const adminDb = getFirestore(app);

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { inviteCode, name, email, password } = body;

        if (!inviteCode || !name || !email || !password) {
            return NextResponse.json({ message: "Parameter tidak lengkap (inviteCode, name, email, password)." }, { status: 400 });
        }

        // 1. Validasi Kode Undangan
        const inviteRef = adminDb.collection("invites").doc(inviteCode);
        const inviteDoc = await inviteRef.get();

        if (!inviteDoc.exists) {
            return NextResponse.json({ message: "Kode undangan tidak valid." }, { status: 404 });
        }

        const inviteData = inviteDoc.data();
        if (inviteData?.status !== 'active') {
            return NextResponse.json({ message: "Kode undangan sudah tidak aktif." }, { status: 400 });
        }

        // 2. Buat Pengguna di Firebase Auth
        const userRecord = await adminAuth.createUser({
            email,
            password,
            displayName: name,
            emailVerified: false, // Atau true jika Anda mengirim email verifikasi
        });
        
        // 3. Set Custom Claims untuk Peran
        await adminAuth.setCustomUserClaims(userRecord.uid, { role: inviteData.role });

        // 4. Buat Dokumen Pengguna di Firestore
        const userDocRef = adminDb.collection("users").doc(userRecord.uid);
        
        const newUserDoc: UserData = {
            id: userRecord.uid,
            name: name,
            email: email,
            role: inviteData.role as UserRole,
            tenant_id: inviteData.tenant_id,
            branch_ids: inviteData.branchIds,
            avatarUrl: `https://picsum.photos/seed/${name.split(' ')[0]}/100/100`,
            status: 'active',
        };
        await userDocRef.set({
            ...newUserDoc,
            createdAt: serverTimestamp()
        });

        // 5. (Opsional) Nonaktifkan kode setelah digunakan jika perlu
        // await inviteRef.update({ status: 'inactive' });
        
        return NextResponse.json({ success: true, message: `Akun untuk ${name} telah berhasil dibuat. Silakan masuk.` });

    } catch (error: any) {
        console.error("Error joining tenant:", error);

        if (error.code === 'auth/email-already-exists') {
            return NextResponse.json({ message: "Email ini sudah terdaftar. Silakan gunakan email lain atau masuk." }, { status: 409 });
        }
        if (error.code === 'auth/invalid-password') {
            return NextResponse.json({ message: "Kata sandi tidak valid. Harus minimal 6 karakter." }, { status: 400 });
        }
        
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
