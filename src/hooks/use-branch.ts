
"use client";

import * as React from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useUser, useFirestore } from "@/firebase";
import type { Branch } from "@/lib/types";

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
    if ((isAuthLoading && !force) || !user || !firestore) return;

    setIsLoading(true);

    if (user.branch_ids && user.branch_ids.length > 0) {
      const q = query(
        collection(firestore, "branches"),
        where("__name__", "in", user.branch_ids)
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const branches = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
        setAvailableBranches(branches);

        const storedBranchId = localStorage.getItem(BRANCH_STORAGE_KEY);
        
        let initialBranch: Branch | undefined;

        if (storedBranchId && user.branch_ids.includes(storedBranchId)) {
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
    const unsub = fetchBranches();
    return () => {
        unsub?.then(u => u && u());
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
