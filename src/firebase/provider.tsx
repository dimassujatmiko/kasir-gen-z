
'use client';

import React, { DependencyList, createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore, doc, getDoc } from 'firebase/firestore';
import { Auth, User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { FirebaseStorage } from 'firebase/storage';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener'
import type { User, UserData } from '@/lib/types';

// Add this line to disable the App Check debug token in production
if (typeof window !== 'undefined') {
  (window as any).FIREBASE_APPCHECK_DEBUG_TOKEN = false;
}

interface FirebaseProviderProps {
  children: ReactNode;
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
  storage: FirebaseStorage;
}

// Internal state for user authentication
interface UserAuthState {
  user: User | null; // Changed to our custom User type
  isUserLoading: boolean;
  userError: Error | null;
}

// Combined state for the Firebase context
export interface FirebaseContextState {
  areServicesAvailable: boolean; // True if core services (app, firestore, auth instance) are provided
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null; // The Auth service instance
  storage: FirebaseStorage | null;
  // User authentication state
  user: User | null; // Changed to our custom User type
  isUserLoading: boolean; // True during initial auth check
  userError: Error | null; // Error from auth listener
  refreshUser: () => Promise<void>; // Function to manually refresh user data
}

// Return type for useFirebase()
export interface FirebaseServicesAndUser {
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
  storage: FirebaseStorage;
  user: User | null;
  isUserLoading: boolean;
  userError: Error | null;
  refreshUser: () => Promise<void>;
}

// React Context
export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

/**
 * FirebaseProvider manages and provides Firebase services and user authentication state.
 */
export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({
  children,
  firebaseApp,
  firestore,
  auth,
  storage,
}) => {
  const [userAuthState, setUserAuthState] = useState<UserAuthState>({
    user: null,
    isUserLoading: true, // Start loading until first auth event
    userError: null,
  });

  const fetchUserProfile = useCallback(async (firebaseUser: FirebaseUser): Promise<User | null> => {
    const userDocRef = doc(firestore, "users", firebaseUser.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (userDocSnap.exists()) {
      const userData = userDocSnap.data() as UserData;
      return Object.assign(firebaseUser, userData) as User;
    }

    if (firebaseUser.email === 'superadmin@multytenant.dev') {
      const superAdminData: UserData = {
          id: firebaseUser.uid,
          name: 'Super Admin',
          email: firebaseUser.email || '',
          role: 'superadmin',
          tenant_id: 'superadmin',
          branch_ids: [],
          avatarUrl: ''
      };
       return Object.assign(firebaseUser, superAdminData) as User;
    }
    return null;
  }, [firestore]);

  const refreshUser = useCallback(async () => {
    if (auth.currentUser) {
      // Re-fetch the user profile from Firestore
      const userProfile = await fetchUserProfile(auth.currentUser);
      setUserAuthState(prevState => ({ ...prevState, user: userProfile }));
    }
  }, [auth, fetchUserProfile]);


  // Effect to subscribe to Firebase auth state changes
  useEffect(() => {
    if (!auth) { 
      setUserAuthState({ user: null, isUserLoading: false, userError: new Error("Auth service not provided.") });
      return;
    }

    setUserAuthState({ user: null, isUserLoading: true, userError: null });

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => { 
        if (firebaseUser) {
          try {
            const userProfile = await fetchUserProfile(firebaseUser);
            setUserAuthState({ user: userProfile, isUserLoading: false, userError: null });
          } catch(error) {
             console.error("FirebaseProvider: Error fetching user profile:", error);
             setUserAuthState({ user: null, isUserLoading: false, userError: error as Error });
          }
        } else {
          setUserAuthState({ user: null, isUserLoading: false, userError: null });
        }
      },
      (error) => {
        console.error("FirebaseProvider: onAuthStateChanged error:", error);
        setUserAuthState({ user: null, isUserLoading: false, userError: error });
      }
    );
    return () => unsubscribe(); 
  }, [auth, fetchUserProfile]);

  // Effect for periodic token refresh
  useEffect(() => {
    if (!auth || !userAuthState.user) {
      return;
    }

    // Set an interval to refresh the token periodically to prevent session expiry issues.
    // Firebase ID tokens expire after 1 hour. We refresh every 30 minutes to be safe.
    const intervalId = setInterval(async () => {
      try {
        const currentUser = auth.currentUser;
        if (currentUser) {
          console.log('Proactively refreshing auth token...');
          await currentUser.getIdToken(true); // Force refresh the token.
          console.log('Auth token has been refreshed.');
        }
      } catch (error) {
        console.error('Error during periodic token refresh:', error);
        // If refresh fails, it might be due to network issues or the user's session
        // being revoked. The onAuthStateChanged listener should handle the latter case.
      }
    }, 30 * 60 * 1000); // 30 minutes in milliseconds.

    // Cleanup function to clear the interval when the user logs out or the component unmounts.
    return () => clearInterval(intervalId);
  }, [auth, userAuthState.user]); // This effect depends on the auth service and the user's state.


  // Memoize the context value
  const contextValue = useMemo((): FirebaseContextState => {
    const servicesAvailable = !!(firebaseApp && firestore && auth && storage);
    return {
      areServicesAvailable: servicesAvailable,
      firebaseApp: servicesAvailable ? firebaseApp : null,
      firestore: servicesAvailable ? firestore : null,
      auth: servicesAvailable ? auth : null,
      storage: servicesAvailable ? storage : null,
      user: userAuthState.user,
      isUserLoading: userAuthState.isUserLoading,
      userError: userAuthState.userError,
      refreshUser,
    };
  }, [firebaseApp, firestore, auth, storage, userAuthState, refreshUser]);

  return (
    <FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};

/**
 * Hook to access core Firebase services and user authentication state.
 * Throws error if core services are not available or used outside provider.
 */
export const useFirebase = (): FirebaseServicesAndUser => {
  const context = useContext(FirebaseContext);

  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider.');
  }

  if (!context.areServicesAvailable || !context.firebaseApp || !context.firestore || !context.auth || !context.storage) {
    throw new Error('Firebase core services not available. Check FirebaseProvider props.');
  }

  return {
    firebaseApp: context.firebaseApp,
    firestore: context.firestore,
    auth: context.auth,
    storage: context.storage,
    user: context.user,
    isUserLoading: context.isUserLoading,
    userError: context.userError,
    refreshUser: context.refreshUser,
  };
};

/** Hook to access Firebase Auth instance. */
export const useAuth = (): Auth => {
  const { auth } = useFirebase();
  return auth;
};

/** Hook to access Firestore instance. */
export const useFirestore = (): Firestore => {
  const { firestore } = useFirebase();
  return firestore;
};

/** Hook to access Firebase App instance. */
export const useFirebaseApp = (): FirebaseApp => {
  const { firebaseApp } = useFirebase();
  return firebaseApp;
};

type MemoFirebase <T> = T & {__memo?: boolean};

export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T | (MemoFirebase<T>) {
  const memoized = useMemo(factory, deps);
  
  if(typeof memoized !== 'object' || memoized === null) return memoized;
  (memoized as MemoFirebase<T>).__memo = true;
  
  return memoized;
}
