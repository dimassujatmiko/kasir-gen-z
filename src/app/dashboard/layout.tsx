
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useBranch } from "@/contexts/branch-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { activeBranch, isLoading: isBranchLoading } = useBranch();
  const router = useRouter();

  const isLoading = isAuthLoading || isBranchLoading;

  React.useEffect(() => {
    if (!isLoading && !user) {
      router.push("/");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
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
        <SidebarInset>
          <AppHeader />
          <main className="flex-1 p-3 sm:p-6 lg:p-8 overflow-y-auto h-screen">
            <div className="max-w-screen-2xl mx-auto h-full">
              {!activeBranch ? (
                 <div className="flex h-[calc(100vh-10rem)] w-full items-center justify-center">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h2 className="text-2xl font-semibold">Tidak Ada Cabang Aktif</h2>
                        <p className="text-muted-foreground">Silakan pilih cabang untuk melanjutkan atau hubungi administrator.</p>
                    </div>
                </div>
              ) : (
                children
              )}
            </div>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

    


    

    