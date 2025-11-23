

"use client";

import React from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { type MenuItem, type MenuCategory, type Branch, type OrderItem as OrderItemType } from "@/lib/types";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, PlusCircle, MinusCircle, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";


type OrderCalculations = {
    subtotal: number;
    tax: number;
    serviceCharge: number;
    total: number;
};

const TAX_RATE = 0.11; // 11% PPN
const SERVICE_RATE = 0.05; // 5% service charge


export default function PublicMenuPage() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenant");
  const branchId = searchParams.get("branch");
  const tableName = searchParams.get("table");
  const { toast } = useToast();
  const db = useFirestore();

  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [categories, setCategories] = React.useState<MenuCategory[]>([]);
  const [branch, setBranch] = React.useState<Branch | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);

  // State for ordering
  const [orderItems, setOrderItems] = React.useState<OrderItemType[]>([]);
  const [customerName, setCustomerName] = React.useState("");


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
  }, [tenantId, branchId, db]);

  const handleAddItem = (item: MenuItem) => {
    setOrderItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.menuItemId === item.id);
      if (existingItem) {
        return prevItems.map((i) =>
          i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, { menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }];
    });
    toast({
        title: `${item.name} ditambahkan`,
        description: "Item telah ditambahkan ke keranjang Anda.",
    })
  };

  const handleRemoveItem = (itemId: string) => {
    setOrderItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.menuItemId === itemId);
      if (existingItem && existingItem.quantity > 1) {
        return prevItems.map((i) =>
          i.menuItemId === itemId ? { ...i, quantity: i.quantity - 1 } : i
        );
      }
      return prevItems.filter((i) => i.menuItemId !== itemId);
    });
  };

  const handleClearItem = (itemId: string) => {
    setOrderItems((prevItems) => prevItems.filter((i) => i.menuItemId !== itemId));
  };
  
  const orderCalculations = React.useMemo((): OrderCalculations => {
    const subtotal = orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const tax = subtotal * TAX_RATE;
    const serviceCharge = subtotal * SERVICE_RATE;
    const total = subtotal + tax + serviceCharge;
    return { subtotal, tax, serviceCharge, total };
  }, [orderItems]);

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
    <>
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
            src={branch?.heroImageUrl || "https://picsum.photos/seed/coffeeshop/1200/400"}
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

      <main className="mt-6 pb-24">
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
                        className="flex flex-col overflow-hidden cursor-pointer group"
                        onClick={() => handleAddItem(item)}
                      >
                        <div className="relative h-48 w-full overflow-hidden">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                            data-ai-hint={item.imageHint}
                          />
                           <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-full h-10 w-10 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                                <PlusCircle className="h-6 w-6" />
                            </div>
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

    {/* Floating Action Button for Mobile */}
    <div className="fixed bottom-4 right-4 z-50">
    <Sheet>
        <SheetTrigger asChild>
        <Button className={cn("h-16 w-16 rounded-full shadow-lg transition-all duration-300", orderItems.length === 0 && "scale-0")}>
            <div className="flex flex-col items-center">
                <ShoppingCart className="h-6 w-6" />
                <span className="text-xs font-bold">{orderItems.reduce((acc, item) => acc + item.quantity, 0)} item</span>
            </div>
        </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-full max-h-[90vh] flex flex-col p-0">
            <SheetHeader className="p-6 pb-2">
                <SheetTitle>Pesanan Anda</SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-6 space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="customer-name">Nama Anda</Label>
                    <Input 
                        id="customer-name"
                        placeholder="Masukkan nama Anda"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                    />
                </div>
                <Separator />
                {orderItems.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">Keranjang Anda kosong.</p>
                ) : (
                    orderItems.map((item) => (
                    <div key={item.menuItemId} className="flex items-center gap-2">
                        <div className="flex-1">
                        <p className="font-medium leading-snug">{item.name}</p>
                        <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
                        </div>
                        <div className="flex items-center gap-1">
                            <Button size="icon" variant="ghost" className="rounded-full h-8 w-8" onClick={() => handleRemoveItem(item.menuItemId)}>
                                <MinusCircle className="h-4 w-4" />
                            </Button>
                            <span className="font-bold w-5 text-center text-sm">{item.quantity}</span>
                            <Button size="icon" variant="ghost" className="rounded-full h-8 w-8" onClick={() => handleAddItem(menuItems.find(mi => mi.id === item.menuItemId)!)}>
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                        <p className="font-semibold min-w-[50px] text-right text-sm">{formatCurrency(item.price * item.quantity)}</p>
                        <Button size="icon" variant="ghost" className="rounded-full text-destructive hover:text-destructive/80 h-8 w-8" onClick={() => handleClearItem(item.menuItemId)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                    ))
                )}
            </div>
            
            {orderItems.length > 0 && (
                <div className="border-t p-6 space-y-4">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center text-sm">
                            <span>Subtotal</span>
                            <span>{formatCurrency(orderCalculations.subtotal)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span>Pajak (11%)</span>
                            <span>{formatCurrency(orderCalculations.tax)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span>Servis (5%)</span>
                            <span>{formatCurrency(orderCalculations.serviceCharge)}</span>
                        </div>
                        <Separator />
                        <div className="flex justify-between items-center text-lg font-bold pt-1">
                            <span>Total</span>
                            <span>{formatCurrency(orderCalculations.total)}</span>
                        </div>
                    </div>
                    <Button className="w-full" size="lg" disabled={!customerName}>
                        {customerName ? "Pesan Sekarang" : "Masukkan Nama Anda"}
                    </Button>
                </div>
            )}
        </SheetContent>
    </Sheet>
    </div>
    </>
  );
}
