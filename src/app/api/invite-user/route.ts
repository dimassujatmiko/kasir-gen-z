
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, cert } from "firebase-admin/app";

// Explicitly initialize with the correct project ID to avoid audience mismatch
const adminApp: App =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        projectId: "studio-4504437334-70b89",
      });

const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp);

export async function POST(req: NextRequest) {
    try {
        const authorization = req.headers.get("Authorization");
        if (!authorization?.startsWith("Bearer ")) {
            return NextResponse.json({ message: "Token otorisasi tidak ada atau formatnya salah." }, { status: 401 });
        }
        const idToken = authorization.split("Bearer ")[1];
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const inviterUid = decodedToken.uid;

        // Fetch inviter's data to check role and tenant
        const inviterDoc = await adminDb.collection("users").doc(inviterUid).get();
        if (!inviterDoc.exists || inviterDoc.data()?.role !== 'owner') {
             return NextResponse.json({ message: "Hanya pemilik yang dapat mengundang pengguna." }, { status: 403 });
        }
        
        const body = await req.json();
        const { email, role, branchIds, tenantId } = body;

        // Basic validation
        if (!email || !role || !branchIds || !tenantId) {
            return NextResponse.json({ message: "Parameter tidak lengkap." }, { status: 400 });
        }
        
        if (inviterDoc.data()?.tenant_id !== tenantId) {
             return NextResponse.json({ message: "Tindakan tidak diizinkan." }, { status: 403 });
        }

        console.log(`Mencoba membuat pengguna dengan email: ${email}`);
        
        const userRecord = await adminAuth.createUser({
          email,
          emailVerified: false,
          disabled: false,
        });

        console.log(`Pengguna berhasil dibuat di Auth: ${userRecord.uid}`);

        const userDocRef = adminDb.collection("users").doc(userRecord.uid);
        await userDocRef.set({
          name: email.split('@')[0],
          email: email,
          role: role,
          branch_ids: branchIds,
          tenant_id: tenantId,
          avatarUrl: `https://picsum.photos/seed/${userRecord.uid}/100/100`,
          createdAt: new Date(),
          status: 'invited',
        });

        console.log(`Dokumen pengguna berhasil dibuat di Firestore untuk: ${userRecord.uid}`);
        
        return NextResponse.json({ success: true, message: `Undangan berhasil dikirim ke ${email}.` });

    } catch (error: any) {
        console.error("Error inviting user:", error);
        if (error.code === 'auth/email-already-exists') {
            return NextResponse.json({ message: "Email ini sudah terdaftar." }, { status: 409 });
        }
        if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked') {
            return NextResponse.json({ message: "Sesi Anda telah berakhir. Silakan muat ulang halaman." }, { status: 401 });
        }
        if (error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
