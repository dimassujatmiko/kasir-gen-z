'use client';

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminBillingPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Billing
        </h1>
        <p className="text-muted-foreground">
          Kelola langganan dan siklus tagihan untuk semua tenant.
        </p>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Manajemen Billing</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="h-48 flex items-center justify-center">
                <p className="text-muted-foreground">Halaman manajemen billing akan segera hadir.</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
