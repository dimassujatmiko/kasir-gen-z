
import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";


export const metadata: Metadata = {
  title: "Tampilan Dapur",
  description: "Tampilan pesanan langsung untuk staf dapur.",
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

    