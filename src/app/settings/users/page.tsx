
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// This page's functionality has been merged into /team
// This component now just redirects.
export default function SettingsUsersRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/team');
  }, [router]);

  return null;
}
