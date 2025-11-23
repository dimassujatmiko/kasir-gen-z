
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { type MenuItem, type MenuCategory } from "@/lib/types";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function PublicMenuPage() {
  const searchParams = useSearchParams();
  const tableId = searchParams.get("table");

  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [categories, setCategories] = React.useState<MenuCategory[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchMenuData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Assume tenantId is fetched from URL or a default one for public access
        const tenantId = "tenant-1"; // This should be dynamic in a real multi-tenant app

        const itemsQuery = query(
          collection(db, "menuItems"),
          where("tenant_id", "==", tenantId)
        );
        const catsQuery = query(
          collection(db, "menuCategories"),
          where("tenant_id", "==", tenantId)
        );

        const [itemsSnapshot, catsSnapshot] = await Promise.all([
          getDocs(itemsQuery),
          getDocs(catsQuery),
        ]);

        const itemsData = itemsSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as MenuItem)
        );
        const catsData = catsSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as MenuCategory)
        );

        setMenuItems(itemsData);
        setCategories(catsData);
      } catch (e) {
        console.error("Error fetching menu:", e);
        setError("Tidak dapat memuat menu. Silakan coba lagi nanti.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMenuData();
  }, []);

  const displayedCategories = React.useMemo(() => {
    const categoryNames = new Set(menuItems.map((item) => item.category));
    return categories.filter((cat) => categoryNames.has(cat.name));
  }, [menuItems, categories]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold tracking-tight font-headline">
          Menu Kami
        </h1>
        <p className="text-muted-foreground">
          {tableId ? `Selamat datang di meja ${tableId}` : "Lihat pilihan kami"}
        </p>
      </div>

      {isLoading && (
        <div className="space-y-8">
            <Skeleton className="h-10 w-1/3 mx-auto" />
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
      )}

      {error && (
        <div className="text-center py-20">
          <p className="text-destructive font-semibold">{error}</p>
        </div>
      )}

      {!isLoading && !error && (
        <ScrollArea className="h-[calc(100vh-10rem)] pr-4">
          <div className="space-y-10">
            {displayedCategories.map((category) => (
              <div key={category.id}>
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
            {menuItems.length === 0 && (
              <div className="text-center py-20">
                <p className="text-muted-foreground">Menu saat ini kosong.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

    