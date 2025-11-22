
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { User, Branch, SubscriptionStatus } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

// This is a placeholder for the actual user data that will come from Firebase.
// In a multi-tenant app, all these users would belong to the same tenant.
let mockUsers: User[] = [
    // The 'owner' role is the "super admin" for a specific tenant (the coffeeshop business).
    { id: 'user-1', name: 'Alex Doe', email: 'owner@coffeeshop.com', role: 'owner', tenant_id: 'tenant-1', branch_ids: ['branch-1', 'branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar1/100/100', salary: 10000000, subscriptionStatus: 'active' },
    // An 'admin' might manage one or more specific branches but doesn't have tenant-wide settings access.
    { id: 'user-2', name: 'Brenda Smith', email: 'admin@coffeeshop.com', role: 'admin', tenant_id: 'tenant-1', branch_ids: ['branch-1'], avatarUrl: 'https://picsum.photos/seed/avatar2/100/100', salary: 7000000 },
    { id: 'user-3', name: 'Charlie Brown', email: 'kasir.jakarta@coffeeshop.com', role: 'kasir', tenant_id: 'tenant-1', branch_ids: ['branch-1'], avatarUrl: 'https://picsum.photos/seed/avatar3/100/100', salary: 4500000 },
    { id: 'user-4', name: 'Diana Prince', email: 'barista.bandung@coffeeshop.com', role: 'barista', tenant_id: 'tenant-1', branch_ids: ['branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar4/100/100', salary: 4200000 },
    { id: 'user-5', name: 'Ethan Hunt', email: 'hr@coffeeshop.com', role: 'hr', tenant_id: 'tenant-1', branch_ids: ['branch-1', 'branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar5/100/100', salary: 6500000 },
];

// This is a placeholder for the actual branch data that will come from Firebase.
let mockBranches: Branch[] = [
    { id: 'branch-1', tenant_id: 'tenant-1', name: 'Kafe Sentral', location: 'Jakarta Pusat' },
    { id: 'branch-2', tenant_id: 'tenant-1', name: 'Kafe Selatan', location: 'Jakarta Selatan' },
];

export function addMockBranch(branch: Branch) {
    mockBranches.push(branch);
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  signup?: (name: string, businessName: string, email: string, pass: string) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | null>(null);

const USER_STORAGE_KEY = "multy_tenant_user";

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
    let statusChanged = false;

    if (userToCheck.subscriptionStatus === 'trial' && userToCheck.trialEndsAt && now > userToCheck.trialEndsAt) {
      updatedUser.subscriptionStatus = 'expired';
      statusChanged = true;
      toast({
        variant: "destructive",
        title: "Free Trial Expired",
        description: "Your 7-day free trial has ended. Please subscribe to continue.",
      });
    }

    if (statusChanged) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    }
    
    return updatedUser;
  }

  React.useEffect(() => {
    try {
      const storedUserJson = localStorage.getItem(USER_STORAGE_KEY);
      if (storedUserJson) {
        const storedUser = JSON.parse(storedUserJson);
        const checkedUser = checkSubscription(storedUser);
        setUser(checkedUser);

        if(checkedUser.subscriptionStatus === 'expired') {
            // Here you could redirect to a dedicated billing page e.g. router.push('/billing');
            console.log("Subscription expired. Access will be limited.");
        }

      }
    } catch (e) {
      console.error("Failed to parse user from localStorage", e);
      localStorage.removeItem(USER_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, pass: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const foundUser = mockUsers.find((u) => u.email === email);
        if (foundUser) { // In a real app, you'd also check the password
          const checkedUser = checkSubscription(foundUser);
          setUser(checkedUser);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(checkedUser));

          if (checkedUser.subscriptionStatus === 'expired') {
            reject(new Error("Your subscription has expired. Please renew to continue."));
            return;
          }

          resolve();
        } else {
          reject(new Error("Invalid email or password."));
        }
      }, 1000);
    });
  };

  const signup = async (name: string, businessName: string, email: string, pass: string): Promise<void> => {
     return new Promise((resolve, reject) => {
      setTimeout(() => {
        const existingUser = mockUsers.find((u) => u.email === email);
        if (existingUser) {
            return reject(new Error("A user with this email already exists."));
        }
        
        const newTenantId = `tenant-${Date.now()}`;
        const newBranchId = `branch-${Date.now()}`;

        const newBranch: Branch = {
            id: newBranchId,
            tenant_id: newTenantId,
            name: businessName,
            location: 'Main Branch'
        };

        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 7);

        const newUser: User = {
            id: `user-${Date.now()}`,
            name,
            email,
            role: 'owner',
            tenant_id: newTenantId,
            branch_ids: [newBranchId],
            avatarUrl: `https://picsum.photos/seed/${name.split(' ')[0]}/100/100`,
            subscriptionStatus: 'trial',
            trialEndsAt: trialEndsAt.getTime(),
        };

        // In a real app, you'd save these to a database. Here we just update the mock data.
        mockUsers.push(newUser);
        addMockBranch(newBranch);
        
        setUser(newUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
        localStorage.setItem("active_branch_id", newBranchId);

        resolve();
      }, 1000);
    });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem("active_branch_id");
    router.push("/");
  };

  const value = { user, isLoading, login, logout, signup };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
