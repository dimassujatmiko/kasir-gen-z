
import { getAuth } from "firebase-admin/auth";
import { getFirestore, serverTimestamp } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";
import { UserData } from "@/lib/types";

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
        const authorization = req.headers.get("Authorization");
        if (!authorization?.startsWith("Bearer ")) {
            return NextResponse.json({ message: "Token otorisasi tidak ada atau formatnya salah." }, { status: 401 });
        }
        const idToken = authorization.split("Bearer ")[1];
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const inviterUid = decodedToken.uid;
        
        const inviterDoc = await adminDb.collection("users").doc(inviterUid).get();
        if (!inviterDoc.exists || inviterDoc.data()?.role !== 'owner') {
             return NextResponse.json({ message: "Hanya pemilik yang dapat mengundang pengguna." }, { status: 403 });
        }
        const tenantId = inviterDoc.data()?.tenant_id;
        if (!tenantId) {
            return NextResponse.json({ message: "ID Tenant pengundang tidak ditemukan." }, { status: 400 });
        }
        
        const body = await req.json();
        const { email, role, branchIds } = body;

        if (!email || !role || !branchIds) {
            return NextResponse.json({ message: "Parameter tidak lengkap (email, role, branchIds)." }, { status: 400 });
        }

        // Check if user with this email already exists in the tenant
        const existingUserQuery = await adminDb.collection('users').where('email', '==', email).where('tenant_id', '==', tenantId).limit(1).get();
        if(!existingUserQuery.empty) {
            return NextResponse.json({ message: `Pengguna dengan email ${email} sudah ada di bisnis ini.` }, { status: 409 });
        }

        // Placeholder document for invited user
        const newUserDoc: Partial<UserData> = {
            email: email,
            role: role,
            tenant_id: tenantId,
            branch_ids: branchIds,
            status: 'invited',
            invitedAt: serverTimestamp(),
        };

        await adminDb.collection("users").add(newUserDoc);
        
        return NextResponse.json({ success: true, message: `Undangan telah dikirim ke ${email}. Pengguna dapat masuk dengan email ini untuk mengaktifkan akun.` });

    } catch (error: any) {
        console.error("Error inviting user:", error);
        if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
