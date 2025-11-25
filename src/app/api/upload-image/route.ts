import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";
import { UserData } from "@/lib/types";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Inisialisasi Firebase Admin SDK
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

// Konfigurasi S3 Client
const s3Client = new S3Client({
    endpoint: process.env.S3_ENDPOINT!,
    region: process.env.S3_REGION!,
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
});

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

        const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
             return NextResponse.json({ message: "Format data URL gambar tidak valid." }, { status: 400 });
        }
        const contentType = matches[1];
        const base64Data = matches[2];
        const buffer = Buffer.from(base64Data, 'base64');
        
        const fileName = `${uid}-${Date.now()}-${Math.round(Math.random() * 1E9)}`;
        const storagePath = `tenants/${tenantId}/${pathSubfolder}/${fileName}`;

        const uploadParams = {
            Bucket: process.env.S3_BUCKET_NAME!,
            Key: storagePath,
            Body: buffer,
            ContentType: contentType,
            ACL: 'public-read', // Agar file bisa diakses publik
        };

        await s3Client.send(new PutObjectCommand(uploadParams));

        const publicUrl = `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET_NAME}/${storagePath}`;

        await adminDb.collection("media").add({
            tenantId: tenantId,
            userId: uid,
            url: publicUrl,
            storagePath: storagePath,
            fileName: fileName,
            uploadedAt: new Date(),
        });
        
        return NextResponse.json({ success: true, url: publicUrl });

    } catch (error: any) {
        console.error("Error uploading image via API:", error);
         if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked' || error.code === 'auth/argument-error') {
            return NextResponse.json({ message: "Token ID tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman." }, { status: 401 });
        }
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
