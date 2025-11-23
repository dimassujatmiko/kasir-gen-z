
"use client";

import * as React from "react";
import { collection, getDocs, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./auth-context";
import type { Branch } from "@/lib/types";

interface BranchContextType {
  availableBranches: Branch[];
  activeBranch: Branch | null;
  setActiveBranch: (branchId: string) => void;
  isLoading: boolean;
  refreshBranches?: () => void;
}

const BranchContext = React.createContext<BranchContextType | null>(null);

const BRANCH_STORAGE_KEY = "active_branch_id";

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [activeBranch, setActiveBranchState] = React.useState<Branch | null>(null);
  const [availableBranches, setAvailableBranches] = React.useState<Branch[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchBranches = React.useCallback(async (force = false) => {
    if (isAuthLoading && !force) return;

    if (user && user.tenant_id) {
        setIsLoading(true);
        try {
            const userBranches = await new Promise<Branch[]>((resolve, reject) => {
                const q = query(
                    collection(db, "branches"), 
                    where("tenant_id", "==", user.tenant_id),
                    where("__name__", "in", user.branch_ids)
                );
                const unsubscribe = onSnapshot(q, (querySnapshot) => {
                    const branches = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
                    resolve(branches);
                    unsubscribe();
                }, (error) => {
                    reject(error);
                    unsubscribe();
                });
            });

            setAvailableBranches(userBranches);

            const storedBranchId = localStorage.getItem(BRANCH_STORAGE_KEY);
            
            let initialBranch: Branch | undefined;

            if (storedBranchId && user.branch_ids.includes(storedBranchId)) {
                initialBranch = userBranches.find(b => b.id === storedBranchId);
            }
            
            if (!initialBranch && userBranches.length > 0) {
                initialBranch = userBranches[0];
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
        } catch (error) {
            console.error("Error fetching branches:", error);
            setAvailableBranches([]);
            setActiveBranchState(null);
        }
    } else {
        setAvailableBranches([]);
        setActiveBranchState(null);
        localStorage.removeItem(BRANCH_STORAGE_KEY);
    }
    setIsLoading(false);
  }, [user, isAuthLoading]);

  React.useEffect(() => {
    fetchBranches();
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

  const value = {
    availableBranches,
    activeBranch,
    setActiveBranch,
    isLoading: isAuthLoading || isLoading,
    refreshBranches: () => fetchBranches(true),
  };

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}

export const useBranch = () => {
  const context = React.useContext(BranchContext);
  if (context === null) {
    throw new Error("useBranch must be used within a BranchProvider");
  }
  return context;
};
