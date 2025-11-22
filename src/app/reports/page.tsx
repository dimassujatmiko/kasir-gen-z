
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AreaChart, FileText, Banknote, Receipt, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const reportCards = [
  {
    title: "Laporan Penjualan",
    description: "Analisis pendapatan harian, mingguan, dan bulanan.",
    icon: AreaChart,
    link: "/reports/sales",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan Laba & Rugi",
    description: "Pantau profitabilitas bisnis Anda secara keseluruhan.",
    icon: FileText,
    link: "/reports/profit-loss",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan HPP / COGS",
    description: "Rincian biaya pokok penjualan untuk setiap item menu.",
    icon: Banknote,
    link: "/reports/cogs",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan Pajak & Servis",
    description: "Rekapitulasi pajak dan biaya servis yang terkumpul.",
    icon: Percent,
    link: "/reports/tax-service",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan Pengeluaran",
    description: "Catat dan lacak semua biaya operasional bisnis.",
    icon: Receipt,
    link: "/reports/expenses",
    cta: "Lihat Laporan",
  },
];

export default function ReportsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Laporan Keuangan
          </h1>
          <p className="text-muted-foreground">
            Pusat analisis dan laporan untuk bisnis Anda.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <div className="flex-shrink-0">
                <card.icon className="h-8 w-8 text-primary" />
              </div>
              <div className="flex-1">
                <CardTitle className="font-headline text-lg">{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href={card.link}>{card.cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

       <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Akan Datang</CardTitle>
            <CardDescription>
              Fitur laporan lainnya sedang dalam pengembangan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Rekonsiliasi Pembayaran (QRIS, cash, e-wallet)</li>
                <li>Manajemen & Kalkulasi Penggajian</li>
            </ul>
          </CardContent>
        </Card>
    </div>
  );
}
