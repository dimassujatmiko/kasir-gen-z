
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { getAuth, getFirestore } from "@/firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp, runTransaction, collection, query, where, getDocs, updateDoc } from "firebase/firestore";
import type { User, Branch, SubscriptionStatus } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { initializeFirebase } from "@/firebase";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  signup?: (name: string, businessName: string, email: string, phone: string, pass: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const { auth, firestore: db } = initializeFirebase();

  const fetchUserProfile = React.useCallback(async (firebaseUser: FirebaseUser): Promise<User | null> => {
    const userDocRef = doc(db, "users", firebaseUser.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      return { id: firebaseUser.uid, ...userDocSnap.data() } as User;
    }
    return null;
  }, [db]);

  const checkSubscription = (userToCheck: User): User => {
    if (userToCheck.role !== 'owner') {
      return userToCheck;
    }

    const now = new Date().getTime();
    let updatedUser = { ...userToCheck };
    
    if (userToCheck.subscriptionStatus === 'trial' && userToCheck.trialEndsAt && now > userToCheck.trialEndsAt) {
      updatedUser.subscriptionStatus = 'expired';
      toast({
        variant: "destructive",
        title: "Uji Coba Gratis Berakhir",
        description: "Uji coba gratis 7 hari Anda telah berakhir. Silakan berlangganan untuk melanjutkan.",
      });
    }
    
    return updatedUser;
  }

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        const userData = await fetchUserProfile(firebaseUser);
        if (userData) {
          const checkedUser = checkSubscription(userData);
          setUser(checkedUser);
          if(checkedUser.subscriptionStatus === 'expired') {
            console.log("Langganan berakhir. Akses akan dibatasi.");
          }
        } else {
          console.error("Tidak ada profil pengguna yang ditemukan di Firestore untuk pengguna yang masuk.");
          setUser(null);
          await signOut(auth);
        }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [auth, fetchUserProfile]);

  const login = async (email: string, pass: string): Promise<void> => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signup = async (name: string, businessName: string, email: string, phone: string, pass: string): Promise<void> => {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      const firebaseUser = userCredential.user;

      if (!firebaseUser) {
        throw new Error("Gagal membuat pengguna.");
      }

      // Check if an invited user document already exists
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", email), where("status", "==", "invited"));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        // Invited user exists, update their document
        const invitedUserDoc = querySnapshot.docs[0];
        const userDocRef = doc(db, "users", firebaseUser.uid);
        
        // We need to delete the placeholder doc and create a new one with the correct ID
        await runTransaction(db, async (transaction) => {
            const existingData = invitedUserDoc.data();
            transaction.delete(invitedUserDoc.ref);
            transaction.set(userDocRef, {
                ...existingData,
                id: firebaseUser.uid,
                name,
                phone,
                status: 'active', // Update status to active
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
        });
        
        const updatedUserData = (await getDoc(userDocRef)).data() as Omit<User, 'id'>;
        setUser({ id: firebaseUser.uid, ...updatedUserData });

      } else {
        // This is a new owner registration
        const newTenantId = `tenant-${firebaseUser.uid}`;
        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 7);
        
        await runTransaction(db, async (transaction) => {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const newBranchRef = doc(collection(db, "branches"));

          const newUser: Omit<User, 'id'> = {
              name,
              email,
              phone,
              role: 'owner',
              tenant_id: newTenantId,
              branch_ids: [newBranchRef.id],
              avatarUrl: `https://picsum.photos/seed/${name.split(' ')[0]}/100/100`,
              subscriptionStatus: 'trial',
              trialEndsAt: trialEndsAt.getTime(),
          };
          
          const newBranch: Omit<Branch, 'id'> = {
              tenant_id: newTenantId,
              name: businessName,
              location: 'Cabang Utama'
          };

          transaction.set(userDocRef, { ...newUser, createdAt: serverTimestamp() });
          transaction.set(newBranchRef, { ...newBranch, createdAt: serverTimestamp() });

          const fullUser = { id: firebaseUser.uid, ...newUser };
          setUser(fullUser);
          localStorage.setItem("active_branch_id", newBranchRef.id);
        });
      }
  };

  const logout = async () => {
    await signOut(auth);
    localStorage.removeItem("active_branch_id");
    router.push("/");
  };
  
  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };


  const value = { user, isLoading, login, logout, signup, sendPasswordReset };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return context;
};
