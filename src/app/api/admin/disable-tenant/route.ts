
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, applicationDefault } from "firebase-admin/app";

if (!getApps().length) {
  initializeApp({
    credential: applicationDefault(),
  });
}

const adminAuth = getAuth();
const adminDb = getFirestore();

export async function POST(req: NextRequest) {
    try {
        const authorization = req.headers.get("Authorization");
        if (!authorization?.startsWith("Bearer ")) {
            return NextResponse.json({ message: "Token otorisasi tidak ada atau formatnya salah." }, { status: 401 });
        }
        const idToken = authorization.split("Bearer ")[1];
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const invokerUid = decodedToken.uid;

        // Verify that the invoker is a superadmin
        const invokerDoc = await adminDb.collection("users").doc(invokerUid).get();
        if (!invokerDoc.exists || invokerDoc.data()?.role !== 'superadmin') {
             return NextResponse.json({ message: "Hanya superadmin yang dapat melakukan tindakan ini." }, { status: 403 });
        }

        const body = await req.json();
        const { tenantId } = body;

        if (!tenantId) {
            return NextResponse.json({ message: "ID tenant tidak disediakan." }, { status: 400 });
        }

        // 1. Find all users associated with the tenant
        const usersSnapshot = await adminDb.collection('users').where('tenant_id', '==', tenantId).get();
        
        if (usersSnapshot.empty) {
            // If no users, just update the tenant status and return
            await adminDb.collection('tenants').doc(tenantId).update({ status: 'disabled' });
            return NextResponse.json({ success: true, message: "Tenant tidak memiliki pengguna, status telah diperbarui." });
        }

        // 2. Disable each user in Firebase Auth
        const disablePromises = usersSnapshot.docs.map(doc => {
            console.log(`Menonaktifkan pengguna: ${doc.id}`);
            return adminAuth.updateUser(doc.id, { disabled: true });
        });
        await Promise.all(disablePromises);

        // 3. Update the tenant's status in Firestore
        await adminDb.collection('tenants').doc(tenantId).update({ status: 'disabled' });

        return NextResponse.json({ success: true, message: "Tenant dan semua pengguna terkait telah dinonaktifkan." });

    } catch (error: any) {
        console.error("Error disabling tenant:", error);
        if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
