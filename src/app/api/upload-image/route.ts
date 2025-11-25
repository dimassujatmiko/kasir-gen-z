
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";
import { UserData } from "@/lib/types";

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
const adminStorage = getStorage(app);

export async function POST(req: NextRequest) {
    try {
        const authorization = req.headers.get("Authorization");
        if (!authorization?.startsWith("Bearer ")) {
            return NextResponse.json({ message: "Token otorisasi tidak ada atau formatnya salah." }, { status: 401 });
        }
        const idToken = authorization.split("Bearer ")[1];
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const uid = decodedToken.uid;

        const userDocRef = adminDb.collection("users").doc(uid);
        const userDoc = await userDocRef.get();
        if (!userDoc.exists) {
            return NextResponse.json({ message: "Pengguna tidak ditemukan." }, { status: 404 });
        }
        const tenantId = (userDoc.data() as UserData).tenant_id;
        if (!tenantId) {
            return NextResponse.json({ message: "Tenant ID tidak ditemukan pada pengguna." }, { status: 400 });
        }

        const body = await req.json();
        const { image: dataUrl, pathSubfolder } = body;

        if (!dataUrl || !pathSubfolder) {
            return NextResponse.json({ message: "Data gambar atau path subfolder tidak disediakan." }, { status: 400 });
        }

        // Ekstrak tipe konten dan data base64
        const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
             return NextResponse.json({ message: "Format data URL gambar tidak valid." }, { status: 400 });
        }
        const contentType = matches[1];
        const base64Data = matches[2];
        const buffer = Buffer.from(base64Data, 'base64');
        
        const fileName = `${uid}-${Date.now()}-${Math.round(Math.random() * 1E9)}`;
        const storagePath = `tenants/${tenantId}/${pathSubfolder}/${fileName}`;

        const bucket = adminStorage.bucket();
        const file = bucket.file(storagePath);
        
        await file.save(buffer, {
            metadata: {
                contentType: contentType,
            },
        });

        // Buat URL yang dapat diakses publik
        const [url] = await file.getSignedUrl({
            action: 'read',
            expires: '03-09-2491' // Tanggal jauh di masa depan
        });

        // Simpan metadata ke Firestore
        await adminDb.collection("media").add({
            tenantId: tenantId,
            userId: uid,
            url: url,
            storagePath: storagePath,
            fileName: fileName,
            uploadedAt: new Date(),
        });
        
        return NextResponse.json({ success: true, url });

    } catch (error: any) {
        console.error("Error uploading image via API:", error);
         if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
