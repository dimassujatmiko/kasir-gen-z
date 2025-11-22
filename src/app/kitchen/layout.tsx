import type { Metadata } from "next";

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
    <div className="min-h-screen bg-muted/40">
      {children}
    </div>
  );
}
