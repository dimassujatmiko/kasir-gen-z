
"use server";

import { initializeApp, getApps, App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { UserRole } from "@/lib/types";

// Inisialisasi Firebase Admin SDK.
// Di lingkungan Google Cloud (seperti Firebase Studio), `initializeApp()` tanpa argumen
// akan secara otomatis menggunakan Application Default Credentials.
const adminApp: App = !getApps().length
    ? initializeApp()
    : getApps()[0];

const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp);


interface InviteUserParams {
  email: string;
  role: Exclude<UserRole, "owner">;
  branchIds: string[];
  tenantId: string;
}

export async function inviteUserServerAction(params: InviteUserParams): Promise<{ success: boolean; message: string }> {
  const { email, role, branchIds, tenantId } = params;

  try {
    console.log(`Mencoba membuat pengguna dengan email: ${email}`);
    
    // 1. Create the user in Firebase Authentication
    // This will automatically trigger Firebase to send a password setup email
    const userRecord = await adminAuth.createUser({
      email,
      emailVerified: false,
      disabled: false,
    });

    console.log(`Pengguna berhasil dibuat di Auth: ${userRecord.uid}`);

    // 2. Create the user document in Firestore
    const userDocRef = adminDb.collection("users").doc(userRecord.uid);
    await userDocRef.set({
      name: email.split('@')[0],
      email: email,
      role: role,
      branch_ids: branchIds,
      tenant_id: tenantId,
      avatarUrl: `https://picsum.photos/seed/${userRecord.uid}/100/100`,
      createdAt: new Date(),
      status: 'invited', // The user is invited until they log in for the first time
    });

    console.log(`Dokumen pengguna berhasil dibuat di Firestore untuk: ${userRecord.uid}`);
    
    return { success: true, message: `Undangan berhasil dikirim ke ${email}.` };

  } catch (error) {
    console.error("Error inviting user:", error);
    if (error instanceof Error) {
        if ('code' in error && (error as any).code === 'auth/email-already-exists') {
            return { success: false, message: "Email ini sudah terdaftar. Pengguna mungkin sudah ada." };
        }
        return { success: false, message: error.message };
    }
    return { success: false, message: "Terjadi kesalahan yang tidak diketahui." };
  }
}

export async function deleteUserServerAction(uid: string): Promise<{ success: boolean, message: string }> {
    try {
        await adminAuth.deleteUser(uid);
        await adminDb.collection('users').doc(uid).delete();
        
        return { success: true, message: "Pengguna berhasil dihapus." };
    } catch (error) {
        console.error("Error deleting user:", error);
        if (error instanceof Error) {
            if ('code' in error && (error as any).code === 'auth/user-not-found') {
                // If user doesn't exist in auth, still try to delete from firestore
                try {
                    await adminDb.collection('users').doc(uid).delete();
                    return { success: true, message: "Pengguna (hanya data Firestore) berhasil dihapus." };
                } catch (dbError) {
                     return { success: false, message: "Pengguna tidak ditemukan di Auth, dan gagal dihapus dari Firestore." };
                }
            }
            return { success: false, message: error.message };
        }
        return { success: false, message: "Terjadi kesalahan yang tidak diketahui." };
    }
}
