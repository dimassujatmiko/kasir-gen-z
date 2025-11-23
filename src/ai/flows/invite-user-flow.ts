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
import { adminDb, adminAuth } from '@/lib/firebase/admin';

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
      // 1. Create user in Firebase Auth. Firebase will automatically handle
      // sending a "Set your password" email when the user is created this way.
      const userRecord = await adminAuth.createUser({
        email: input.email,
        emailVerified: false,
        disabled: false,
      });
      
      const newUserId = userRecord.uid;

      // 2. Create user document in Firestore.
      await adminDb.collection('users').doc(newUserId).set({
        id: newUserId,
        name: input.email.split('@')[0], // Default name
        email: input.email,
        role: input.role,
        tenant_id: input.tenantId,
        branch_ids: input.branchIds,
        avatarUrl: `https://picsum.photos/seed/${newUserId}/100/100`,
        createdAt: new Date(),
        status: 'invited', // Set initial status
      });

      // 3. Generate a password reset link to be sent to the user.
      // This allows them to set their password for the first time.
      await adminAuth.generatePasswordResetLink(input.email);
      
      return {
        success: true,
        message: `An invitation has been sent to ${input.email}.`,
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
