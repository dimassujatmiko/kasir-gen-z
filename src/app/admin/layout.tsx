
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/firebase";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const router = useRouter();

  const isLoading = isAuthLoading;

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
        <SidebarInset>
          <AppHeader />
          <main className="flex-1 p-3 sm:p-6 lg:p-8 overflow-y-auto h-screen">
            <div className="max-w-screen-2xl mx-auto h-full">
              {children}
            </div>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

    