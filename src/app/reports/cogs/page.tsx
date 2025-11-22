import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  } from "@/components/ui/card";
  
  export default function CogsPage() {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Laporan HPP (COGS)</h1>
            <p className="text-muted-foreground">
              Rincian biaya pokok penjualan untuk item menu Anda.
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
            <p className="text-muted-foreground">Fitur untuk menganalisis biaya bahan baku untuk setiap item menu yang terjual akan segera tersedia. Ini akan membantu Anda mengoptimalkan harga dan profitabilitas. Terima kasih atas kesabaran Anda!</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  