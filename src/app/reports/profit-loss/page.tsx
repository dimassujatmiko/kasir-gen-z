import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  } from "@/components/ui/card";
  
  export default function ProfitLossPage() {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Laporan Laba & Rugi</h1>
            <p className="text-muted-foreground">
              Analisis profitabilitas bisnis Anda.
            </p>
          </div>
        </div>
  
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Under Construction</CardTitle>
            <CardDescription>
              Halaman laporan ini sedang dalam pengembangan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Fitur untuk menganalisis pendapatan, biaya pokok penjualan (COGS), dan laba kotor akan segera tersedia di sini. Terima kasih atas kesabaran Anda!</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  