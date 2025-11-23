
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

        const inviterDoc = await adminDb.collection("users").doc(inviterUid).get();
        if (!inviterDoc.exists || inviterDoc.data()?.role !== 'owner') {
             return NextResponse.json({ message: "Hanya pemilik yang dapat menghapus pengguna." }, { status: 403 });
        }

        const body = await req.json();
        const { uid } = body;

        if (!uid) {
            return NextResponse.json({ message: "UID pengguna tidak disediakan." }, { status: 400 });
        }
        
        // Prevent owner from deleting themselves
        if (uid === inviterUid) {
            return NextResponse.json({ message: "Anda tidak dapat menghapus akun Anda sendiri." }, { status: 400 });
        }

        await adminAuth.deleteUser(uid);
        await adminDb.collection('users').doc(uid).delete();
        
        return NextResponse.json({ success: true, message: "Pengguna berhasil dihapus." });

    } catch (error: any) {
        console.error("Error deleting user:", error);
         if (error.code === 'auth/user-not-found') {
            try {
                const { uid } = await req.json();
                await adminDb.collection('users').doc(uid).delete();
                return NextResponse.json({ success: true, message: "Pengguna (hanya data Firestore) berhasil dihapus." });
            } catch (dbError) {
                return NextResponse.json({ message: "Pengguna tidak ditemukan di Auth, dan gagal dihapus dari Firestore." }, { status: 500 });
            }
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
