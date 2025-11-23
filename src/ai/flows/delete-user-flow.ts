
'use server';
/**
 * @fileOverview User deletion flow.
 *
 * - deleteUser - A function that handles the user deletion process.
 * - DeleteUserInput - The input type for the deleteUser function.
 * - DeleteUserOutput - The return type for the deleteUser function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps } from 'firebase-admin/app';

// Initialize Firebase Admin SDK if not already done.
if (!getApps().length) {
  initializeApp();
}

const DeleteUserInputSchema = z.object({
  userId: z.string(),
});
export type DeleteUserInput = z.infer<typeof DeleteUserInputSchema>;

const DeleteUserOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
export type DeleteUserOutput = z.infer<typeof DeleteUserOutputSchema>;

export async function deleteUser(
  input: DeleteUserInput
): Promise<DeleteUserOutput> {
  return deleteUserFlow(input);
}

const deleteUserFlow = ai.defineFlow(
  {
    name: 'deleteUserFlow',
    inputSchema: DeleteUserInputSchema,
    outputSchema: DeleteUserOutputSchema,
  },
  async (input) => {
    try {
      const auth = getAuth();
      const firestore = getFirestore();

      // 1. Delete user from Firebase Auth
      await auth.deleteUser(input.userId);

      // 2. Delete user document from Firestore
      await firestore.collection('users').doc(input.userId).delete();
      
      return {
        success: true,
        message: 'User has been deleted successfully from Authentication and Firestore.',
      };
    } catch (error: any) {
      let errorMessage = 'An unexpected error occurred.';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'User not found in Firebase Authentication. They may have already been deleted.';
        // Optional: still try to delete from Firestore just in case
        try {
            await getFirestore().collection('users').doc(input.userId).delete();
        } catch (dbError) {
             console.error('Error cleaning up Firestore user after auth-not-found:', dbError);
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      console.error('Error in deleteUserFlow:', error);
      return {
        success: false,
        message: errorMessage,
      };
    }
  }
);
