'use client';

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminLogsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Logs
        </h1>
        <p className="text-muted-foreground">
          Tinjau log aktivitas penting dari seluruh sistem.
        </p>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Log Aktivitas</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="h-48 flex items-center justify-center">
                <p className="text-muted-foreground">Halaman log aktivitas akan segera hadir.</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
