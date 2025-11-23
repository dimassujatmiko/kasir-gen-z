'use client';

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminTenantsPage() {
  
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Manajemen Tenant
        </h1>
        <p className="text-muted-foreground">
          Lihat dan kelola semua tenant yang terdaftar di aplikasi.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Semua Tenant</CardTitle>
          <CardDescription>
            Daftar semua bisnis yang menggunakan platform Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Bisnis</TableHead>
                <TableHead>Pemilik</TableHead>
                <TableHead>Status Langganan</TableHead>
                <TableHead>Tanggal Bergabung</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                        Tidak ada data tenant untuk ditampilkan.
                    </TableCell>
                </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
