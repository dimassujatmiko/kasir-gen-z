
'use client';

import { useCallback } from 'react';
import { useFirebase } from '@/firebase/provider';
import { signOut as firebaseSignOut } from 'firebase/auth';

/**
 * Hook specifically for accessing the authenticated user's state and actions.
 * This provides the User object, loading status, auth errors, and a signOut function.
 */
export function useUser() {
  const { user, isUserLoading, userError, auth, refreshUser } = useFirebase();

  const signOut = useCallback(async () => {
    if (auth) {
      try {
        await firebaseSignOut(auth);
      } catch (error) {
        console.error("Error during sign out:", error);
      }
    } else {
      console.error("Firebase Auth instance not available for signOut.");
    }
  }, [auth]);

  return { user, isUserLoading, userError, signOut, refreshUser };
}
