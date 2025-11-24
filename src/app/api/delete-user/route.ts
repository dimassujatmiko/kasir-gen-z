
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
        const inviterUid = decodedToken.uid;

        const inviterDoc = await adminDb.collection("users").doc(inviterUid).get();
        if (!inviterDoc.exists || inviterDoc.data()?.role !== 'owner') {
             return NextResponse.json({ message: "Hanya pemilik yang dapat menghapus pengguna." }, { status: 403 });
        }
        const inviterTenantId = inviterDoc.data()?.tenant_id;

        const body = await req.json();
        const { uid: uidToDelete } = body;

        if (!uidToDelete) {
            return NextResponse.json({ message: "UID pengguna tidak disediakan." }, { status: 400 });
        }
        
        // Prevent owner from deleting themselves
        if (uidToDelete === inviterUid) {
            return NextResponse.json({ message: "Anda tidak dapat menghapus akun Anda sendiri." }, { status: 400 });
        }

        // Security Check: Verify the user to be deleted belongs to the inviter's tenant
        const userToDeleteDoc = await adminDb.collection("users").doc(uidToDelete).get();
        if (!userToDeleteDoc.exists || userToDeleteDoc.data()?.tenant_id !== inviterTenantId) {
             return NextResponse.json({ message: "Anda tidak memiliki izin untuk menghapus pengguna ini." }, { status: 403 });
        }

        await adminAuth.deleteUser(uidToDelete);
        await adminDb.collection('users').doc(uidToDelete).delete();
        
        return NextResponse.json({ success: true, message: "Pengguna berhasil dihapus." });

    } catch (error: any) {
        console.error("Error deleting user:", error);
         if (error.code === 'auth/user-not-found') {
            try {
                // If user doesn't exist in Auth, maybe they still exist in Firestore.
                // This can happen if Auth deletion succeeded but Firestore deletion failed previously.
                const body = await req.json().catch(() => ({}));
                const { uid } = body;
                if (uid) {
                    await adminDb.collection('users').doc(uid).delete();
                    return NextResponse.json({ success: true, message: "Pengguna (hanya data Firestore) berhasil dihapus." });
                }
                 return NextResponse.json({ message: "Pengguna tidak ditemukan di Auth. UID tidak ada." }, { status: 400 });

            } catch (dbError) {
                return NextResponse.json({ message: "Pengguna tidak ditemukan di Auth, dan gagal dihapus dari Firestore." }, { status: 500 });
            }
        }
        if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
