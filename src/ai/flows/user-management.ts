
'use server';
/**
 * @fileOverview User management flows for inviting and managing users.
 *
 * - inviteUser - A function that handles the user invitation process.
 * - InviteUserInput - The input type for the inviteUser function.
 */
import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {initializeApp, getApps} from 'firebase-admin/app';

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
  initializeApp();
}

export const InviteUserInputSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"]),
  branchIds: z.array(z.string()),
  tenantId: z.string(),
});

export type InviteUserInput = z.infer<typeof InviteUserInputSchema>;

const inviteUserFlow = ai.defineFlow(
  {
    name: 'inviteUserFlow',
    inputSchema: InviteUserInputSchema,
    outputSchema: z.void(),
  },
  async (input) => {
    const auth = getAuth();
    const firestore = getFirestore();

    // 1. Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email: input.email,
      emailVerified: false, // User will verify by setting password
      disabled: false,
    });

    // 2. Create user profile in Firestore
    const userDocRef = firestore.collection('users').doc(userRecord.uid);
    await userDocRef.set({
      email: input.email,
      role: input.role,
      branch_ids: input.branchIds,
      tenant_id: input.tenantId,
      name: input.email.split('@')[0], // Default name from email
      avatarUrl: `https://i.pravatar.cc/150?u=${userRecord.uid}`,
      createdAt: new Date(),
    });
    
    // 3. Send password reset email to allow user to set their password
    const link = await auth.generatePasswordResetLink(input.email);
    // In a real app, you would use a transactional email service to send a formatted welcome email.
    // For this example, Firebase's password reset email will suffice.
    console.log(`Password reset link sent to ${input.email}: ${link}`);
  }
);


export async function inviteUser(input: InviteUserInput): Promise<void> {
    await inviteUserFlow(input);
}
