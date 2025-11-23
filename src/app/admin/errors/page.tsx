'use client';

import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminErrorsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Error Logs
        </h1>
        <p className="text-muted-foreground">
          Tinjau log error yang terjadi di seluruh sistem.
        </p>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Log Error</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="h-48 flex items-center justify-center">
                <p className="text-muted-foreground">Halaman log error akan segera hadir.</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
