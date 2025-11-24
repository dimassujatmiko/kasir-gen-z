
'use client';

import { AreaChart, Briefcase, DollarSign, Package, Users, ChefHat } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  {
    icon: <Briefcase className="h-8 w-8 text-primary" />,
    title: 'Manajemen Multi-Cabang',
    description: 'Kelola semua cabang bisnismu dari satu dasbor terpusat. Pantau penjualan, inventaris, dan tim di setiap lokasi dengan mudah.',
  },
  {
    icon: <DollarSign className="h-8 w-8 text-primary" />,
    title: 'Point of Sale (POS) Modern',
    description: 'Sistem kasir yang intuitif dan cepat. Terima pesanan, proses pembayaran, dan kirim pesanan langsung ke dapur atau bar.',
  },
  {
    icon: <ChefHat className="h-8 w-8 text-primary" />,
    title: 'Kitchen Display System (KDS)',
    description: 'Pesanan dari kasir akan langsung tampil di layar dapur secara real-time, mengurangi kesalahan dan mempercepat waktu penyajian.',
  },
  {
    icon: <Package className="h-8 w-8 text-primary" />,
    title: 'Inventaris & Resep Cerdas',
    description: 'Lacak stok bahan baku secara otomatis setiap kali ada penjualan. Tentukan resep untuk setiap item menu untuk perhitungan HPP yang akurat.',
  },
  {
    icon: <AreaChart className="h-8 w-8 text-primary" />,
    title: 'Laporan Keuangan Komprehensif',
    description: 'Dapatkan laporan laba rugi, HPP, dan penjualan secara real-time. Buat keputusan bisnis yang lebih baik berbasis data.',
  },
  {
    icon: <Users className="h-8 w-8 text-primary" />,
    title: 'Manajemen Tim & Peran',
    description: 'Undang anggota tim Anda dan berikan peran yang berbeda (Admin, Kasir, Barista) dengan hak akses yang dapat disesuaikan per cabang.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur-sm">
        <div className="container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <div className="bg-primary p-3 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 375 374.999991" preserveAspectRatio="xMidYMid" className="h-6 w-6 text-primary-foreground stroke-current fill-current"><path d="M 368.234375 187.488281 C 368.234375 235.773438 349.4375 281.167969 315.292969 315.300781 C 281.15625 349.4375 235.761719 368.246094 187.476562 368.246094 C 143.679688 368.246094 102.261719 352.773438 69.460938 324.417969 C 66.097656 321.515625 62.832031 318.480469 59.664062 315.3125 C 58.980469 314.628906 58.320312 313.929688 57.644531 313.238281 L 65.78125 302.132812 L 219.464844 92.332031 L 147.472656 92.332031 C 124.976562 92.332031 109.070312 94.875 99.753906 99.9375 C 90.292969 105.152344 83.089844 115.363281 78.164062 130.585938 L 73.425781 130.585938 C 73.5625 124.140625 74.722656 113.308594 76.925781 98.09375 C 78.019531 90.6875 78.566406 85.480469 78.566406 82.464844 C 78.566406 82.054688 78.421875 79.515625 78.152344 74.859375 C 91.996094 76.5 110.78125 77.328125 134.507812 77.328125 L 250.09375 77.328125 L 77.5 313.429688 C 106.929688 339.160156 145.417969 354.769531 187.488281 354.769531 C 279.726562 354.769531 354.761719 279.726562 354.761719 187.488281 C 354.761719 151.191406 343.128906 117.5625 323.410156 90.113281 L 332.121094 79.046875 C 355.558594 110.15625 368.234375 147.847656 368.234375 187.488281 Z M 187.488281 20.207031 C 225.003906 20.207031 259.679688 32.625 287.621094 53.574219 L 109.425781 294.105469 L 225.628906 294.105469 C 240.855469 294.105469 257.71875 294.921875 276.230469 296.574219 C 276.777344 290.953125 279.3125 280.945312 283.835938 266.539062 C 288.640625 251.3125 291.175781 240.691406 291.445312 234.660156 L 286.707031 234.660156 C 280.945312 247.546875 272.789062 258.105469 262.234375 266.328125 C 251.265625 274.835938 232.8125 279.082031 206.910156 279.082031 L 140.882812 279.082031 L 300.058594 63.859375 L 308.15625 52.921875 C 304.140625 49.308594 299.984375 45.878906 295.699219 42.671875 C 264.625 19.351562 227.03125 6.730469 187.488281 6.730469 C 139.203125 6.730469 93.808594 25.535156 59.671875 59.671875 C 25.527344 93.808594 6.730469 139.203125 6.730469 187.488281 C 6.730469 220.53125 15.546875 252.214844 32.050781 279.871094 L 41.980469 269.9375 C 28.128906 245.589844 20.207031 217.445312 20.207031 187.488281 C 20.207031 95.25 95.242188 20.207031 187.488281 20.207031 Z M 187.488281 20.207031 " fill="currentColor" fillOpacity="1" fillRule="nonzero" /></svg>
            </div>
            <span className="font-headline">Kasir Gen Z</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login">Masuk</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Daftar Sekarang</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative py-20 md:py-32 px-4 sm:px-6 lg:px-8">
          <div
            aria-hidden="true"
            className="absolute inset-0 grid grid-cols-2 -space-x-52 opacity-40 dark:opacity-20"
          >
            <div className="h-56 bg-gradient-to-br from-primary to-purple-400/50 dark:from-blue-700 blur-3xl"></div>
            <div className="h-32 bg-gradient-to-r from-cyan-400/50 to-sky-300 blur-3xl"></div>
          </div>
          <div className="container relative text-center">
            <div className="max-w-3xl mx-auto">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-headline tracking-tight">
                Aplikasi Kasir untuk <span className="text-primary">Bisnis Generasi Baru</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground">
                Dari Point of Sale modern hingga manajemen inventaris cerdas, kelola bisnismu dengan gaya, efisien, dan tanpa batas.
              </p>
              <div className="mt-8 flex justify-center gap-4">
                <Button size="lg" asChild>
                  <Link href="/signup">Mulai Uji Coba Gratis</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="#fitur">Lihat Fitur</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="py-20 bg-muted/40 px-4 sm:px-6 lg:px-8">
          <div className="container">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold font-headline">Fitur Kekinian untuk Bisnismu</h2>
              <p className="mt-2 text-muted-foreground max-w-2xl mx-auto">
                Kami menyediakan semua yang kamu butuhkan untuk menjalankan dan mengembangkan bisnismu.
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <Card key={index}>
                  <CardHeader className="flex flex-row items-center gap-4">
                    {feature.icon}
                    <CardTitle className="font-headline text-xl m-0">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-4 sm:px-6 lg:px-8">
            <div className="container grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                <div className="space-y-4">
                    <h2 className="text-3xl font-bold font-headline">Dibangun untuk Berkembang</h2>
                    <p className="text-muted-foreground text-lg">
                        Mulai dari satu kedai kopi kecil hingga puluhan cabang di seluruh kota, platform kami dirancang untuk tumbuh bersamamu. Tambah cabang, undang tim, dan kelola menu secara terpusat tanpa hambatan.
                    </p>
                    <Button asChild>
                        <Link href="/signup">Mulai Sekarang</Link>
                    </Button>
                </div>
                <div className="relative h-80 rounded-xl overflow-hidden shadow-lg">
                   <Image src="https://picsum.photos/seed/coffee-network/600/400" alt="Scalability" fill className="object-cover" data-ai-hint="network diagram" />
                </div>
            </div>
        </section>

        <section className="py-20 bg-primary text-primary-foreground px-4 sm:px-6 lg:px-8">
          <div className="container text-center">
            <h2 className="text-3xl font-bold font-headline">Siap Bikin Bisnismu Naik Kelas?</h2>
            <p className="mt-4 max-w-xl mx-auto text-lg">
              Bergabunglah dengan ratusan pemilik bisnis lainnya dan rasakan kemudahan mengelola usahamu.
            </p>
            <Button size="lg" variant="secondary" className="mt-8" asChild>
              <Link href="/signup">Daftarkan Bisnismu Sekarang</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="container flex flex-col md:flex-row items-center justify-between py-6 gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Kasir Gen Z. All rights reserved.
          </p>
          <div className="flex gap-4">
            <Link href="#" className="text-sm text-muted-foreground hover:text-primary">
              Ketentuan Layanan
            </Link>
            <Link href="#" className="text-sm text-muted-foreground hover:text-primary">
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
