
"use client";

import * as React from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./auth-context";
import type { Branch } from "@/lib/types";

interface BranchContextType {
  availableBranches: Branch[];
  activeBranch: Branch | null;
  setActiveBranch: (branchId: string) => void;
  isLoading: boolean;
}

const BranchContext = React.createContext<BranchContextType | null>(null);

const BRANCH_STORAGE_KEY = "active_branch_id";

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [activeBranch, setActiveBranchState] = React.useState<Branch | null>(null);
  const [availableBranches, setAvailableBranches] = React.useState<Branch[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchBranches = async () => {
        if (isAuthLoading) return;

        if (user && user.tenant_id) {
            setIsLoading(true);
            try {
                // Simplified query: Fetch all branches for the tenant
                const branchesQuery = query(
                    collection(db, "branches"),
                    where("tenant_id", "==", user.tenant_id)
                );
                
                const querySnapshot = await getDocs(branchesQuery);
                const tenantBranches = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
                
                // Filter on the client-side to get only the branches the user has access to
                const userBranches = tenantBranches.filter(branch => user.branch_ids.includes(branch.id));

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
                    localStorage.setItem(BRANCH_STORAGE_KEY, initialBranch.id);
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
    }

    fetchBranches();
  }, [user, isAuthLoading]);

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
