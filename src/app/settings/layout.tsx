
import AppLayout from "../dashboard/layout";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
      <AppLayout>
        {children}
      </AppLayout>
  );
}
