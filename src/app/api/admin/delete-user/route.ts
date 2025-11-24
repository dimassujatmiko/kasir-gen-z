
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";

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
        const invokerUid = decodedToken.uid;

        // Verifikasi bahwa yang melakukan request adalah superadmin
        const invokerDoc = await adminDb.collection("users").doc(invokerUid).get();
        if (!invokerDoc.exists || invokerDoc.data()?.role !== 'superadmin') {
             return NextResponse.json({ message: "Hanya superadmin yang dapat menghapus pengguna." }, { status: 403 });
        }

        const body = await req.json();
        const { uid: uidToDelete } = body;

        if (!uidToDelete) {
            return NextResponse.json({ message: "UID pengguna yang akan dihapus tidak disediakan." }, { status: 400 });
        }
        
        // Mencegah superadmin menghapus dirinya sendiri
        if (uidToDelete === invokerUid) {
            return NextResponse.json({ message: "Superadmin tidak dapat menghapus akunnya sendiri." }, { status: 400 });
        }

        // Hapus pengguna dari Firebase Auth
        await adminAuth.deleteUser(uidToDelete);
        
        // Hapus dokumen pengguna dari Firestore
        await adminDb.collection('users').doc(uidToDelete).delete();
        
        return NextResponse.json({ success: true, message: "Pengguna berhasil dihapus." });

    } catch (error: any) {
        console.error("Error deleting user by superadmin:", error);
         if (error.code === 'auth/user-not-found') {
            // Jika pengguna tidak ditemukan di Auth, coba hapus dari Firestore saja
            try {
                const body = await req.json().catch(() => ({})); // Avoid re-parsing error
                const { uid } = body;
                if (uid) {
                    await adminDb.collection('users').doc(uid).delete();
                    return NextResponse.json({ success: true, message: "Pengguna (hanya data Firestore) berhasil dihapus." });
                }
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
