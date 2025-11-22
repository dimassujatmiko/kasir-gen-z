
"use client";

import * as React from "react";
import { useAuth, addMockBranch } from "./auth-context";
import type { Branch } from "@/lib/types";

// This will be replaced by data from Firestore
const mockBranches: Branch[] = [
    { id: 'branch-1', tenant_id: 'tenant-1', name: 'Kafe Sentral', location: 'Jakarta Pusat' },
    { id: 'branch-2', tenant_id: 'tenant-1', name: 'Kafe Selatan', location: 'Jakarta Selatan' },
];

// Allow other modules to add to this mock data, e.g., the signup flow
export function _addMockBranch(branch: Branch) {
    if (!mockBranches.find(b => b.id === branch.id)) {
        mockBranches.push(branch);
    }
}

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
    if (isAuthLoading) return;

    if (user && user.branch_ids) {
      // In a real app, this would be a Firestore query.
      const userBranches = mockBranches.filter(b => user.branch_ids.includes(b.id));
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
    } else {
      setAvailableBranches([]);
      setActiveBranchState(null);
      localStorage.removeItem(BRANCH_STORAGE_KEY);
    }
    setIsLoading(false);
  }, [user, isAuthLoading]);

  React.useEffect(() => {
    (window as any)._addMockBranch = _addMockBranch;
  }, []);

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
