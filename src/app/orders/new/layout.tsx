import AppLayout from "@/app/dashboard/layout";

export default function NewOrderPageLayout({ children }: { children: React.ReactNode }) {
  return (
      <AppLayout>
        {children}
      </AppLayout>
  );
}
