
import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";


export const metadata: Metadata = {
  title: "Menu",
  description: "Browse our delicious coffee and pastries.",
};

export default function PublicMenuLayout({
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
      <div className="min-h-screen bg-background">
        {children}
        <Toaster />
      </div>
    </ThemeProvider>
  );
}
