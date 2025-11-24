
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";

// Initialize Firebase Admin SDK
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
        const invokerUid = decodedToken.uid;

        // Verify invoker is an owner
        const invokerDoc = await adminDb.collection("users").doc(invokerUid).get();
        if (!invokerDoc.exists || invokerDoc.data()?.role !== 'owner') {
             return NextResponse.json({ message: "Hanya pemilik yang dapat mengubah pengguna." }, { status: 403 });
        }
        const invokerTenantId = invokerDoc.data()?.tenant_id;

        const body = await req.json();
        const { uid, role, branchIds } = body;

        if (!uid || !role || !branchIds) {
            return NextResponse.json({ message: "Parameter tidak lengkap (uid, role, branchIds)." }, { status: 400 });
        }

        // Security Check: Verify the user to be edited belongs to the invoker's tenant
        const userToEditDoc = await adminDb.collection("users").doc(uid).get();
        if (!userToEditDoc.exists || userToEditDoc.data()?.tenant_id !== invokerTenantId) {
             return NextResponse.json({ message: "Anda tidak memiliki izin untuk mengubah pengguna ini." }, { status: 403 });
        }
        
        // Prevent owner from changing their own role
        if (uid === invokerUid && role !== 'owner') {
            return NextResponse.json({ message: "Pemilik tidak dapat mengubah perannya sendiri." }, { status: 400 });
        }

        // Update Firestore document
        const userDocRef = adminDb.collection("users").doc(uid);
        await userDocRef.update({
            role: role,
            branch_ids: branchIds,
        });

        // Set custom claims in Firebase Auth to reflect the role
        await adminAuth.setCustomUserClaims(uid, { role: role });
        
        return NextResponse.json({ success: true, message: `Pengguna ${userToEditDoc.data()?.name} berhasil diperbarui.` });

    } catch (error: any) {
        console.error("Error editing user:", error);
        if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
