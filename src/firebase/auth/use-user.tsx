
'use client';

import { useCallback } from 'react';
import { useFirebase } from '@/firebase/provider';
import { signOut as firebaseSignOut } from 'firebase/auth';

/**
 * Hook specifically for accessing the authenticated user's state and actions.
 * This provides the User object, loading status, auth errors, and a signOut function.
 */
export function useUser() {
  const { user, isUserLoading, userError, auth } = useFirebase();

  const signOut = useCallback(async () => {
    if (auth) {
      await firebaseSignOut(auth);
    } else {
      // Handle the case where auth is not available, though it shouldn't happen
      // if used within the provider.
      console.error("Firebase Auth instance not available for signOut.");
    }
  }, [auth]);

  return { user, isUserLoading, userError, signOut };
}
