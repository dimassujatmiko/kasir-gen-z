
'use server';

import { UserRole } from "./types";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { initializeApp, getApps } from "firebase-admin/app";

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
    initializeApp();
}

const db = getFirestore();
const auth = getAuth();

interface InviteUserParams {
  email: string;
  role: Exclude<UserRole, "owner">;
  branchIds: string[];
  tenantId: string;
}

/**
 * Invites a new user to the application.
 * This server action creates a new user in Firebase Authentication and
 * sets up their user document in Firestore with the specified role and permissions.
 *
 * @param {InviteUserParams} params - The user invitation details.
 * @returns {Promise<{success: boolean, message: string}>} - The result of the operation.
 */
export async function inviteUser(params: InviteUserParams): Promise<{ success: boolean; message: string }> {
  const { email, role, branchIds, tenantId } = params;

  try {
    // 1. Create the user in Firebase Authentication
    const userRecord = await auth.createUser({
      email,
      emailVerified: false,
      // Firebase automatically sends an email to the user to set their password
      // when a user is created this way without a password.
      disabled: false,
    });

    // 2. Create the user document in Firestore
    const userDocRef = db.collection("users").doc(userRecord.uid);
    await userDocRef.set({
      name: email.split('@')[0], // Use email prefix as initial name
      email: email,
      role: role,
      branch_ids: branchIds,
      tenant_id: tenantId,
      avatarUrl: `https://picsum.photos/seed/${userRecord.uid}/100/100`, // Placeholder avatar
      createdAt: new Date(),
    });

    console.log(`Successfully created user: ${userRecord.uid}`);
    return { success: true, message: "User invited successfully." };

  } catch (error) {
    console.error("Error inviting user:", error);
    if (error instanceof Error) {
        // Handle specific Firebase Admin SDK errors
        if ('code' in error && error.code === 'auth/email-already-exists') {
            throw new Error("Email ini sudah digunakan oleh pengguna lain.");
        }
        throw new Error(error.message);
    }
    throw new Error("Terjadi kesalahan yang tidak diketahui saat mengundang pengguna.");
  }
}
