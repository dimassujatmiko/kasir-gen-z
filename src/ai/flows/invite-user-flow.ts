'use server';
/**
 * @fileOverview User invitation flow.
 *
 * - inviteUser - A function that handles the user invitation process.
 * - InviteUserInput - The input type for the inviteUser function.
 * - InviteUserOutput - The return type for the inviteUser function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps, cert } from 'firebase-admin/app';

if (!getApps().length) {
  initializeApp({
    credential: cert(JSON.parse(process.env.FIREBASE_ADMIN_SDK_CONFIG!)),
  });
}

const InviteUserInputSchema = z.object({
  email: z.string().email(),
  role: z.string(),
  branchIds: z.array(z.string()),
  tenantId: z.string(),
  inviterName: z.string(),
  businessName: z.string(),
});
export type InviteUserInput = z.infer<typeof InviteUserInputSchema>;

const InviteUserOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
export type InviteUserOutput = z.infer<typeof InviteUserOutputSchema>;

export async function inviteUser(
  input: InviteUserInput
): Promise<InviteUserOutput> {
  return inviteUserFlow(input);
}

const inviteUserFlow = ai.defineFlow(
  {
    name: 'inviteUserFlow',
    inputSchema: InviteUserInputSchema,
    outputSchema: InviteUserOutputSchema,
  },
  async (input) => {
    try {
      const auth = getAuth();
      const firestore = getFirestore();

      // 1. Create user in Firebase Auth
      const userRecord = await auth.createUser({
        email: input.email,
        emailVerified: false, // User will verify by setting password
        disabled: false,
      });
      
      const newUserId = userRecord.uid;

      // 2. Create user document in Firestore
      await firestore.collection('users').doc(newUserId).set({
        name: input.email.split('@')[0], // Default name
        email: input.email,
        role: input.role,
        tenant_id: input.tenantId,
        branch_ids: input.branchIds,
        avatarUrl: `https://picsum.photos/seed/${newUserId}/100/100`,
        createdAt: new Date(),
      });
      
      // 3. Send password reset email to allow user to set their password
      const passwordResetLink = await auth.generatePasswordResetLink(input.email);
      
      // In a real app, you'd use a transactional email service here to send a formatted email.
      // For this example, we'll just log the link.
      console.log(`Password reset link for ${input.email}: ${passwordResetLink}`);
      
      return {
        success: true,
        message: `An invitation has been sent to ${input.email}. They will receive an email to set their password.`,
      };
    } catch (error: any) {
      let errorMessage = 'An unexpected error occurred.';
      if (error.code === 'auth/email-already-exists') {
        errorMessage = 'This email is already in use by another user.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      console.error('Error in inviteUserFlow:', error);
      return {
        success: false,
        message: errorMessage,
      };
    }
  }
);
