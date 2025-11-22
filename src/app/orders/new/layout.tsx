"use client";

import AppLayout from "@/app/dashboard/layout";
import { NewOrderProvider } from "@/contexts/new-order-context";

export default function NewOrderLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <AppLayout>
            <NewOrderProvider>
                {children}
            </NewOrderProvider>
        </AppLayout>
    );
}
