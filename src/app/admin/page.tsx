'use client';

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// This page just redirects to the first admin sub-page.
export default function AdminRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/tenants');
  }, [router]);

  return null;
}
