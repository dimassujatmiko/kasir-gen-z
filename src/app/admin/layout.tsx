"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/firebase";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useBranch } from "@/hooks/use-branch";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // const { user, isLoading: isAuthLoading } = useUser();
  const { activeBranch, isLoading: isBranchLoading } = useBranch();
  const router = useRouter();

  const isAuthLoading = false;
  const user = { role: 'superadmin' } as any;

  const isLoading = isAuthLoading || isBranchLoading;

  React.useEffect(() => {
    if (!isLoading && (!user || user.role !== 'superadmin')) {
      router.push("/dashboard");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== 'superadmin') {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-6 w-32" />
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
        <AppSidebar />
        <div className="sm:ml-[--sidebar-width] flex flex-col h-full w-full">
          <main className="flex-1 p-3 sm:p-6 lg:p-8 overflow-y-auto h-screen">
            <div className="max-w-screen-2xl mx-auto h-full">
              {children}
            </div>
          </main>
        </div>
    </SidebarProvider>
  );
}
