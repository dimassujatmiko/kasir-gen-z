
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import type { User, Branch, SubscriptionStatus } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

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
        // User is signed in, get their profile from Firestore
        const userDocRef = doc(db, "users", firebaseUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data() as User;
          const checkedUser = checkSubscription(userData);
          setUser(checkedUser);
          if(checkedUser.subscriptionStatus === 'expired') {
            console.log("Langganan berakhir. Akses akan dibatasi.");
          }
        } else {
          // This case should ideally not happen for a logged-in user
          // but as a fallback, we log them out.
          console.error("Tidak ada profil pengguna yang ditemukan di Firestore untuk pengguna yang masuk.");
          setUser(null);
          await signOut(auth);
        }
      } else {
        // User is signed out
        setUser(null);
      }
      setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string): Promise<void> => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signup = async (name: string, businessName: string, email: string, phone: string, pass: string): Promise<void> => {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      const firebaseUser = userCredential.user;

      if (!firebaseUser) {
        throw new Error("Gagal membuat pengguna.");
      }

      const newTenantId = `tenant-${firebaseUser.uid}`;
      const newBranchId = `branch-${Date.now()}`;
      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + 7);

      const newUser: Omit<User, 'id'> = {
          name,
          email,
          phone,
          role: 'owner',
          tenant_id: newTenantId,
          branch_ids: [newBranchId],
          avatarUrl: `https://picsum.photos/seed/${name.split(' ')[0]}/100/100`,
          subscriptionStatus: 'trial',
          trialEndsAt: trialEndsAt.getTime(),
      };
      
      const newBranch: Omit<Branch, 'id'> = {
          tenant_id: newTenantId,
          name: businessName,
          location: 'Cabang Utama'
      };

      // Create user document and branch document in Firestore
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const branchDocRef = doc(db, "branches", newBranchId);

      await setDoc(userDocRef, { ...newUser, createdAt: serverTimestamp() });
      await setDoc(branchDocRef, { ...newBranch, createdAt: serverTimestamp() });
      
      setUser({ id: firebaseUser.uid, ...newUser });
      localStorage.setItem("active_branch_id", newBranchId);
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

    