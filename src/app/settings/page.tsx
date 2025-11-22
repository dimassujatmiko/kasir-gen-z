
'use client';

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// This page just redirects to the first settings sub-page.
export default function SettingsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/settings/branches');
  }, [router]);

  return null;
}
