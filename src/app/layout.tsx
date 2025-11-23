
import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/contexts/auth-context';
import { Toaster } from '@/components/ui/toaster';
import { NotificationProvider } from '@/contexts/notification-context';
import { Inter } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { BranchProvider } from '@/contexts/branch-context';
import { FirebaseClientProvider } from '@/firebase';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'MultyTenant',
  description: 'Aplikasi manajemen coffee shop multi-cabang.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${inter.variable} font-body antialiased`}>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
          <FirebaseClientProvider>
            <AuthProvider>
              <BranchProvider>
                <NotificationProvider>
                  {children}
                  <Toaster />
                </NotificationProvider>
              </BranchProvider>
            </AuthProvider>
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
