
"use client";

import React from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { type MenuItem, type MenuCategory, type Branch } from "@/lib/types";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";

export default function PublicMenuPage() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenant");
  const branchId = searchParams.get("branch");
  const tableName = searchParams.get("table");

  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [categories, setCategories] = React.useState<MenuCategory[]>([]);
  const [branch, setBranch] = React.useState<Branch | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchMenuData = async () => {
      setIsLoading(true);
      setError(null);
      
      if (!tenantId || !branchId) {
        setError("URL tidak valid. Informasi cabang atau tenant tidak ditemukan.");
        setIsLoading(false);
        return;
      }

      try {
        const itemsQuery = query(
          collection(db, "menuItems"),
          where("tenant_id", "==", tenantId)
        );
        const catsQuery = query(
          collection(db, "menuCategories"),
          where("tenant_id", "==", tenantId)
        );
        const branchRef = doc(db, "branches", branchId);

        const [itemsSnapshot, catsSnapshot, branchSnapshot] = await Promise.all([
          getDocs(itemsQuery),
          getDocs(catsQuery),
          getDoc(branchRef),
        ]);

        if (!branchSnapshot.exists() || branchSnapshot.data().tenant_id !== tenantId) {
            throw new Error("Cabang tidak ditemukan atau tidak cocok dengan tenant.");
        }

        const itemsData = itemsSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as MenuItem)
        );
        const catsData = catsSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as MenuCategory)
        );

        setMenuItems(itemsData);
        setCategories(catsData.sort((a, b) => a.name.localeCompare(b.name)));
        setBranch({ id: branchSnapshot.id, ...branchSnapshot.data() } as Branch);

      } catch (e) {
        console.error("Error fetching menu:", e);
        setError("Tidak dapat memuat menu. Silakan coba lagi nanti.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMenuData();
  }, [tenantId, branchId]);

  const allCategories = React.useMemo(() => {
    const categoryNames = new Set(menuItems.map((item) => item.category));
    return categories.filter((cat) => categoryNames.has(cat.name));
  }, [menuItems, categories]);
  
  const displayedMenuItems = React.useMemo(() => {
    if (!selectedCategory) return menuItems;
    return menuItems.filter(item => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const displayedCategories = React.useMemo(() => {
    if (!selectedCategory) return allCategories;
    return allCategories.filter(cat => cat.name === selectedCategory);
  }, [allCategories, selectedCategory]);


  if (isLoading) {
      return (
        <div className="container mx-auto px-4 py-8">
            <div className="text-center mb-8">
                <Skeleton className="h-12 w-2/5 mx-auto" />
                 <Skeleton className="h-5 w-1/4 mx-auto mt-2" />
            </div>
            <div className="space-y-8">
                <Skeleton className="h-10 w-full" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {Array.from({length: 8}).map((_, i) => (
                        <Card key={i}>
                            <Skeleton className="h-48 w-full" />
                            <CardHeader>
                                <Skeleton className="h-6 w-3/4" />
                                <Skeleton className="h-5 w-1/4" />
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
      )
  }

  if (error) {
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="text-center py-20">
                <p className="text-destructive font-semibold">{error}</p>
            </div>
        </div>
    )
  }


  return (
    <div className="container mx-auto px-4 py-8">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm -mx-4 px-4 pt-4 pb-2">
        <div className="text-center mb-4">
            {branch ? (
                <h1 className="text-4xl font-bold tracking-tight font-headline">
                Menu {branch.name}
                </h1>
            ) : null}
            
            <p className="text-muted-foreground mt-2">
            {tableName ? `Selamat datang di Meja ${tableName}` : "Lihat pilihan kami"}
            </p>
        </div>
      </header>

      <div className="relative w-full h-64 rounded-xl overflow-hidden my-8 shadow-lg">
        <Image
            src="https://picsum.photos/seed/coffeeshop/1200/400"
            alt="Coffee shop atmosphere"
            fill
            className="object-cover"
            data-ai-hint="coffee shop"
            priority
        />
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <h2 className="text-4xl font-bold text-white font-headline tracking-wider">Pilihan Spesial Kami</h2>
        </div>
      </div>

      <div className="sticky top-24 z-20 bg-background/95 backdrop-blur-sm py-4">
        <div className="w-full max-w-screen-lg mx-auto">
            <Carousel
                opts={{
                    align: "start",
                    dragFree: true,
                }}
                className="w-full"
                >
                <CarouselContent>
                    <CarouselItem className="basis-auto">
                    <Button
                        variant={!selectedCategory ? 'default' : 'outline'}
                        onClick={() => setSelectedCategory(null)}
                    >
                        Semua Kategori
                    </Button>
                    </CarouselItem>
                    {allCategories.map((category) => (
                    <CarouselItem key={category.id} className="basis-auto">
                        <Button
                        variant={selectedCategory === category.name ? 'default' : 'outline'}
                        onClick={() => setSelectedCategory(category.name)}
                        >
                        {category.name}
                        </Button>
                    </CarouselItem>
                    ))}
                </CarouselContent>
            </Carousel>
        </div>
      </div>

      <main className="mt-6">
          <div className="space-y-10">
            {displayedCategories.map((category) => (
              <div key={category.id} id={`category-${category.id}`}>
                <h2 className="text-3xl font-semibold font-headline mb-6">
                  {category.name}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {menuItems
                    .filter((item) => item.category === category.name)
                    .map((item) => (
                      <Card
                        key={item.id}
                        className="flex flex-col overflow-hidden"
                      >
                        <div className="relative h-48 w-full">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                            data-ai-hint={item.imageHint}
                          />
                        </div>
                        <CardHeader>
                          <CardTitle className="text-xl">{item.name}</CardTitle>
                          <p className="text-lg font-semibold text-primary">
                            {formatCurrency(item.price)}
                          </p>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <p className="text-muted-foreground text-sm">{item.description}</p>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </div>
            ))}
            {displayedMenuItems.length === 0 && (
              <div className="text-center py-20">
                <p className="text-muted-foreground">
                    {selectedCategory ? `Tidak ada item untuk kategori "${selectedCategory}".` : 'Menu saat ini kosong.'}
                </p>
              </div>
            )}
          </div>
      </main>
    </div>
  );
}
