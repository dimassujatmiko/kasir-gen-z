'use client';

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminPaymentsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Payments
        </h1>
        <p className="text-muted-foreground">
          Lihat riwayat pembayaran dari semua tenant.
        </p>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Riwayat Pembayaran</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="h-48 flex items-center justify-center">
                <p className="text-muted-foreground">Halaman riwayat pembayaran akan segera hadir.</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
