
"use client";

import * as React from "react";
import { collection, onSnapshot, query, where, doc, getDoc } from "firebase/firestore";
import { useUser, useFirestore } from "@/firebase";
import type { Branch, User } from "@/lib/types";

interface BranchContextType {
  availableBranches: Branch[];
  activeBranch: Branch | null;
  setActiveBranch: (branchId: string) => void;
  isLoading: boolean;
  refreshBranches?: () => void;
}

const BRANCH_STORAGE_KEY = "active_branch_id";

export function useBranch(): BranchContextType {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  const [activeBranch, setActiveBranchState] = React.useState<Branch | null>(null);
  const [availableBranches, setAvailableBranches] = React.useState<Branch[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchBranches = React.useCallback(async (force = false) => {
    if ((isAuthLoading && !force) || !user || !firestore) {
      if (!isAuthLoading) {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);

    // Fetch the full user profile from Firestore to get branch_ids
    const userDocRef = doc(firestore, "users", user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
      console.error("User profile document not found in Firestore.");
      setIsLoading(false);
      return;
    }

    const userData = userDocSnap.data() as User;
    const branchIds = userData.branch_ids;

    if (branchIds && branchIds.length > 0) {
      const q = query(
        collection(firestore, "branches"),
        where("__name__", "in", branchIds)
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const branches = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
        setAvailableBranches(branches);

        const storedBranchId = localStorage.getItem(BRANCH_STORAGE_KEY);
        
        let initialBranch: Branch | undefined;

        if (storedBranchId && branchIds.includes(storedBranchId)) {
            initialBranch = branches.find(b => b.id === storedBranchId);
        }
        
        if (!initialBranch && branches.length > 0) {
            initialBranch = branches[0];
        }

        if (initialBranch) {
            setActiveBranchState(initialBranch);
            if (initialBranch.id !== storedBranchId) {
                localStorage.setItem(BRANCH_STORAGE_KEY, initialBranch.id);
            }
        } else {
            setActiveBranchState(null);
            localStorage.removeItem(BRANCH_STORAGE_KEY);
        }
        setIsLoading(false);
      }, (error) => {
        console.error("Error fetching branches:", error);
        setAvailableBranches([]);
        setActiveBranchState(null);
        setIsLoading(false);
      });
      
      return unsubscribe;

    } else {
        setAvailableBranches([]);
        setActiveBranchState(null);
        setIsLoading(false);
    }
  }, [user, isAuthLoading, firestore]);

  React.useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    fetchBranches().then(unsub => {
      if (unsub) {
        unsubscribe = unsub;
      }
    });

    return () => {
        if (unsubscribe) {
          unsubscribe();
        }
    }
  }, [fetchBranches]);

  const setActiveBranch = (branchId: string) => {
    const newActiveBranch = availableBranches.find(b => b.id === branchId);
    if (newActiveBranch) {
      setActiveBranchState(newActiveBranch);
      localStorage.setItem(BRANCH_STORAGE_KEY, newActiveBranch.id);
      window.location.reload(); 
    } else {
      console.error(`Branch with id ${branchId} not found or not accessible by user.`);
    }
  };

  return {
    availableBranches,
    activeBranch,
    setActiveBranch,
    isLoading: isAuthLoading || isLoading,
    refreshBranches: () => fetchBranches(true),
  };
}
