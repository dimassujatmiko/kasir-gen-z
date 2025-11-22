'use client';

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// This page just redirects to the first HRD sub-page.
export default function HrdRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/team');
  }, [router]);

  return null;
}

    