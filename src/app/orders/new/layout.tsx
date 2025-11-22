
"use client";

import AppLayout from "@/app/dashboard/layout";
import { NewOrderProvider } from "@/contexts/new-order-context";

export default function NewOrderPageLayout({ children }: { children: React.ReactNode }) {
  return (
    <NewOrderProvider>
        <AppLayout>
            {children}
        </AppLayout>
    </NewOrderProvider>
  );
}
