import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";


export const metadata: Metadata = {
  title: "Kitchen Display",
  description: "Live order display for kitchen staff.",
};

export default function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <div className="min-h-screen bg-muted/40">
        {children}
        <Toaster />
      </div>
    </ThemeProvider>
  );
}
