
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

  React.useEffect(() => {
    if (isAuthLoading || !user || !firestore) {
      if (!isAuthLoading) {
        setIsLoading(false);
      }
      return;
    }

    const branchIds = user.branch_ids;

    if (!branchIds || branchIds.length === 0) {
      setAvailableBranches([]);
      setActiveBranchState(null);
      setIsLoading(false);
      return;
    }

    const q = query(
      collection(firestore, "branches"),
      where("__name__", "in", branchIds)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const branches = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
      setAvailableBranches(branches);

      const storedBranchId = localStorage.getItem(BRANCH_STORAGE_KEY);
      
      let initialBranch: Branch | undefined;

      // 1. Try to find the currently active branch in the new list
      if (activeBranch && branches.some(b => b.id === activeBranch.id)) {
        initialBranch = branches.find(b => b.id === activeBranch.id);
      }
      // 2. Try to find the stored branch ID in the new list
      if (!initialBranch && storedBranchId) {
        initialBranch = branches.find(b => b.id === storedBranchId);
      }
      // 3. Default to the first branch in the list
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
    
    return () => unsubscribe();

  }, [user, isAuthLoading, firestore, activeBranch?.id]);

  const setActiveBranch = (branchId: string) => {
    const newActiveBranch = availableBranches.find(b => b.id === branchId);
    if (newActiveBranch) {
      setActiveBranchState(newActiveBranch);
      localStorage.setItem(BRANCH_STORAGE_KEY, newActiveBranch.id);
      // Reload to ensure all components get the new branch context correctly
      window.location.reload(); 
    } else {
      console.error(`Branch with id ${branchId} not found or not accessible by user.`);
    }
  };
  
  const refreshBranches = () => {
    // This function is kept for potential explicit refresh triggers,
    // but the useEffect will handle most updates automatically.
    // The implementation would be similar to the useEffect logic.
  }

  return {
    availableBranches,
    activeBranch,
    setActiveBranch,
    isLoading: isAuthLoading || isLoading,
    refreshBranches,
  };
}
