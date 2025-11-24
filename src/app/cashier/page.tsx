
"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PlusCircle, MinusCircle, X, Search, CreditCard, Landmark, CircleDollarSign, ShoppingCart, Tags, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { type MenuItem, type MenuCategory, type Order, type Table, type Branch, UserData, Tenant } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useBranch } from "@/hooks/use-branch";
import { collection, query, where, addDoc, serverTimestamp, orderBy, getDocs, getDoc, doc, onSnapshot } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { PaymentSuccessDialog } from "@/components/payment-success-dialog";
import { ReceiptDialog } from "@/components/receipt-dialog";

type OrderItem = MenuItem & { quantity: number };
type OrderCalculations = {
    subtotal: number;
    tax: number;
    serviceCharge: number;
    total: number;
};

interface OrderSummaryProps {
  inSheet?: boolean;
  orderItems: OrderItem[];
  customerName: string;
  setCustomerName: (name: string) => void;
  tableId?: string;
  setTableId: (id: string | undefined) => void;
  tables: Table[];
  handleAddItem: (item: MenuItem) => void;
  handleRemoveItem: (itemId: string) => void;
  handleClearItem: (itemId: string) => void;
  orderCalculations: OrderCalculations;
  handleProcessPayment: (paymentMethod: 'card' | 'qris') => void;
  handleOpenCashDialog: () => void;
  isSubmitting: boolean;
  activeBranch: Branch | null;
}

const OrderSummaryComponent = ({ 
    inSheet = false,
    orderItems,
    customerName,
    setCustomerName,
    tableId,
    setTableId,
    tables,
    handleAddItem,
    handleRemoveItem,
    handleClearItem,
    orderCalculations,
    handleProcessPayment,
    handleOpenCashDialog,
    isSubmitting,
    activeBranch,
 }: OrderSummaryProps) => (
     <Card className={cn(inSheet ? "shadow-none border-none" : "")}>
        <CardHeader>
          <CardTitle className="font-headline">Pesanan Saat Ini</CardTitle>
          <CardDescription>Kelola item untuk {activeBranch?.name}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
              <Input 
                  placeholder="Nama Pelanggan"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
              />
              <Select onValueChange={setTableId} value={tableId}>
                  <SelectTrigger>
                      <SelectValue placeholder="Pilih Meja (atau Bawa Pulang)" />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="takeaway">Bawa Pulang</SelectItem>
                      {tables.map((table) => (
                          <SelectItem key={table.id} value={table.id}>
                              {table.name}
                          </SelectItem>
                      ))}
                  </SelectContent>
              </Select>
          </div>
          
          <Separator />
          
          <div className="space-y-4">
            {orderItems.length === 0 ? (
               <p className="text-muted-foreground text-center py-8">Belum ada item di pesanan.</p>
            ) : (
              orderItems.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <div className="flex-1">
                    <p className="font-medium leading-snug">{item.name}</p>
                    <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="rounded-full h-10 w-10" onClick={() => handleRemoveItem(item.id)}>
                          <MinusCircle className="h-5 w-5" />
                      </Button>
                      <span className="font-bold w-5 text-center">{item.quantity}</span>
                      <Button size="icon" variant="ghost" className="rounded-full h-10 w-10" onClick={() => handleAddItem(item)}>
                          <PlusCircle className="h-5 w-5" />
                      </Button>
                  </div>
                  <p className="font-semibold min-w-[60px] text-right">{formatCurrency(item.price * item.quantity)}</p>
                   <Button size="icon" variant="ghost" className="rounded-full text-destructive hover:text-destructive/80 h-10 w-10" onClick={() => handleClearItem(item.id)}>
                      <X className="h-5 w-5" />
                  </Button>
                </div>
              ))
            )}
          </div>
          {orderItems.length > 0 && <Separator />}

          {orderItems.length > 0 && (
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
                <div className="flex justify-between items-center text-xl font-bold pt-2 border-t mt-2">
                    <span>Total</span>
                    <span>{formatCurrency(orderCalculations.total)}</span>
                </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
           <p className="text-sm text-muted-foreground mb-2">Pilih Metode Pembayaran</p>
           <div className="grid grid-cols-3 gap-2 w-full">
              <Button variant="outline" onClick={handleOpenCashDialog} disabled={isSubmitting || orderItems.length === 0}>
                  <CircleDollarSign className="mr-2 h-4 w-4"/> Tunai
              </Button>
              <Button variant="outline" onClick={() => handleProcessPayment('card')} disabled={isSubmitting || orderItems.length === 0}>
                  <CreditCard className="mr-2 h-4 w-4"/> Kartu
              </Button>
               <Button variant="outline" onClick={() => handleProcessPayment('qris')} disabled={isSubmitting || orderItems.length === 0}>
                  <Landmark className="mr-2 h-4 w-4"/> QRIS
               </Button>
           </div>
        </CardFooter>
      </Card>
);

const TAX_RATE = 0.11; // 11% PPN
const SERVICE_RATE = 0.05; // 5% service charge

export default function CashierPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  
  const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = React.useState("");
  const [tableId, setTableId] = React.useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = React.useState<MenuCategory[]>([]);
  const [tables, setTables] = React.useState<Table[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isCategoryDialogOpen, setCategoryDialogOpen] = React.useState(false);
  
  // State for payment flow
  const [isCashDialogOpen, setCashDialogOpen] = React.useState(false);
  const [cashReceived, setCashReceived] = React.useState<number | string>("");
  const [lastCompletedOrder, setLastCompletedOrder] = React.useState<Order | null>(null);
  const [isPaymentSuccessDialogOpen, setPaymentSuccessDialogOpen] = React.useState(false);
  const [isReceiptDialogOpen, setReceiptDialogOpen] = React.useState(false);
  const [tenantId, setTenantId] = React.useState<string | null>(null);


  React.useEffect(() => {
    if (user?.uid && db) {
      getDoc(doc(db, "users", user.uid)).then(docSnap => {
        if (docSnap.exists()) {
          setTenantId((docSnap.data() as UserData).tenant_id);
        } else {
          setIsLoading(false);
        }
      });
    } else if (!user) {
        setIsLoading(false);
    }
  }, [user, db]);

  React.useEffect(() => {
    if (!tenantId || !activeBranch?.id) {
      setIsLoading(!user);
      return;
    }
  
    let unsubscribeTenant: () => void;
  
    const tenantRef = doc(db, 'tenants', tenantId);
    unsubscribeTenant = onSnapshot(tenantRef, async (tenantSnap) => {
      const tenantData = tenantSnap.data() as Tenant;
      const remoteMenuVersion = tenantData.menuVersion || 1;
  
      const localMenuVersion = localStorage.getItem(`menuVersion_${tenantId}`);
      const cachedMenuItems = localStorage.getItem(`menuItems_${tenantId}`);
      const cachedMenuCategories = localStorage.getItem(`menuCategories_${tenantId}`);
  
      if (localMenuVersion && parseInt(localMenuVersion) === remoteMenuVersion && cachedMenuItems && cachedMenuCategories) {
        setMenuItems(JSON.parse(cachedMenuItems));
        setMenuCategories(JSON.parse(cachedMenuCategories));
        setIsLoading(false);
      } else {
        console.log("Cache is outdated or missing. Fetching fresh menu data...");
        try {
          const menuItemsQuery = query(collection(db, "menuItems"), where("tenant_id", "==", tenantId));
          const categoriesQuery = query(collection(db, "menuCategories"), where("tenant_id", "==", tenantId), orderBy("name"));
  
          const [menuItemsSnapshot, categoriesSnapshot] = await Promise.all([
            getDocs(menuItemsQuery),
            getDocs(categoriesQuery)
          ]);
  
          const fetchedItems = menuItemsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuItem));
          const fetchedCategories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuCategory));
  
          setMenuItems(fetchedItems);
          setMenuCategories(fetchedCategories);
  
          localStorage.setItem(`menuItems_${tenantId}`, JSON.stringify(fetchedItems));
          localStorage.setItem(`menuCategories_${tenantId}`, JSON.stringify(fetchedCategories));
          localStorage.setItem(`menuVersion_${tenantId}`, remoteMenuVersion.toString());
        } catch (error) {
          console.error("Error fetching fresh menu data:", error);
          toast({ variant: "destructive", title: "Gagal memuat data menu" });
        } finally {
          setIsLoading(false);
        }
      }
    }, (error) => {
      console.error("Error listening to tenant document:", error);
      toast({ variant: "destructive", title: "Gagal menyinkronkan data" });
      setIsLoading(false);
    });
  
    // Fetch tables separately as they are branch-specific and not versioned
    const tablesQuery = query(collection(db, "tables"), where("branch_id", "==", activeBranch.id));
    const unsubscribeTables = onSnapshot(tablesQuery, (snapshot) => {
      setTables(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Table)));
    });
  
    return () => {
      if (unsubscribeTenant) unsubscribeTenant();
      unsubscribeTables();
    };
  }, [tenantId, activeBranch, db, toast]);


  const handleAddItem = (item: MenuItem) => {
    setOrderItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.id === item.id);
      if (existingItem) {
        return prevItems.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, { ...item, quantity: 1 }];
    });
  };

  const handleRemoveItem = (itemId: string) => {
    setOrderItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.id === itemId);
      if (existingItem && existingItem.quantity > 1) {
        return prevItems.map((i) =>
          i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i
        );
      }
      return prevItems.filter((i) => i.id !== itemId);
    });
  };

  const handleClearItem = (itemId: string) => {
    setOrderItems((prevItems) => prevItems.filter((i) => i.id !== itemId));
  };
  
  const orderCalculations = React.useMemo(() => {
    const subtotal = orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const tax = subtotal * TAX_RATE;
    const serviceCharge = subtotal * SERVICE_RATE;
    const total = subtotal + tax + serviceCharge;
    return { subtotal, tax, serviceCharge, total };
  }, [orderItems]);

  const resetOrder = () => {
    setOrderItems([]);
    setCustomerName("");
    setTableId(undefined);
    setCashDialogOpen(false);
    setCashReceived("");
    setPaymentSuccessDialogOpen(false);
    setLastCompletedOrder(null);
  }

  const validateOrder = () => {
    if (!customerName) {
        toast({
            variant: "destructive",
            title: "Pesanan Belum Lengkap",
            description: "Nama pelanggan harus diisi.",
        });
        return false;
    }
    if (orderItems.length === 0) {
        toast({
            variant: "destructive",
            title: "Pesanan Belum Lengkap",
            description: "Tidak bisa mengirim pesanan kosong.",
        });
        return false;
    }
     if (!activeBranch || !user) {
        toast({
            variant: "destructive",
            title: "Kesalahan Cabang",
            description: "Tidak ada cabang aktif yang dipilih.",
        });
        return false;
    }
    return true;
  }

  const handleOpenCashDialog = () => {
    if (validateOrder()) {
        setCashDialogOpen(true);
    }
  }

  const handleProcessPayment = (paymentMethod: 'card' | 'qris' | 'cash') => {
    if (validateOrder()) {
        handleSubmitOrderRequest(paymentMethod);
    }
  };

  const handleSubmitOrderRequest = async (paymentMethod: 'cash' | 'card' | 'qris') => {
    if (!activeBranch || !user || !tenantId) return;

    setIsSubmitting(true);
    
    // Create a temporary order request document
    // PRICES AND TOTALS ARE NO LONGER SENT FROM CLIENT.
    // The backend will calculate them based on the menu items in the database.
    const orderRequestData = {
        tenant_id: tenantId,
        branch_id: activeBranch.id,
        user_id: user.uid,
        userName: user.displayName,
        customerName: customerName,
        paymentMethod: paymentMethod,
        items: orderItems.map(oi => ({ // Only send ID and quantity
            menuItemId: oi.id,
            quantity: oi.quantity,
        })),
        tableId: tableId === 'takeaway' ? null : tableId,
        tableName: tableId === 'takeaway' ? 'Takeaway' : tables.find(t => t.id === tableId)?.name,
        cashReceived: paymentMethod === 'cash' ? Number(cashReceived) : undefined,
    };

    try {
        const docRef = await addDoc(collection(db, "order_requests"), orderRequestData);
        
        // This is a *temporary* order object we'll show on the receipt, 
        // the final validated `Order` doc is created on the backend.
        const finalOrderForUI: Order = {
            ...orderRequestData,
            id: docRef.id,
            createdAt: new Date(),
            items: orderItems, // Use client-side items for immediate UI
            subtotal: orderCalculations.subtotal,
            tax: orderCalculations.tax,
            serviceCharge: orderCalculations.serviceCharge,
            total: orderCalculations.total,
            status: 'pending',
        };
        
        setLastCompletedOrder(finalOrderForUI);
        setPaymentSuccessDialogOpen(true);
        setCashDialogOpen(false);

    } catch (error) {
        console.error("Error submitting order request: ", error);
        toast({
            variant: "destructive",
            title: "Gagal Mengirim Pesanan",
            description: "Terjadi kesalahan saat membuat permintaan pesanan.",
        });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const filteredMenuItems = React.useMemo(() => {
    return menuItems.filter(item => {
      const categoryMatch = !selectedCategory || item.category === selectedCategory;
      const searchMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      return categoryMatch && searchMatch;
    });
  }, [selectedCategory, searchTerm, menuItems]);

  const displayedCategories = React.useMemo(() => {
    const categoryNames = new Set(filteredMenuItems.map(item => item.category));
    return menuCategories.filter(cat => categoryNames.has(cat.name));
  }, [filteredMenuItems, menuCategories]);

  const change = React.useMemo(() => {
    const received = typeof cashReceived === 'number' ? cashReceived : 0;
    const total = orderCalculations.total;
    return received - total;
  }, [cashReceived, orderCalculations.total]);

  if (!user) {
    return <div className="flex h-full items-center justify-center"><p>Akses Ditolak</p></div>;
  }

  const orderSummaryProps = {
    orderItems,
    customerName,
    setCustomerName,
    tableId,
    setTableId,
    tables,
    handleAddItem,
    handleRemoveItem,
    handleClearItem,
    orderCalculations,
    handleProcessPayment,
    handleOpenCashDialog,
    isSubmitting,
    activeBranch,
  };

  return (
    <>
    <ReceiptDialog
        order={lastCompletedOrder}
        open={isReceiptDialogOpen}
        onOpenChange={setReceiptDialogOpen}
        activeBranch={activeBranch}
        change={change > 0 ? change : 0}
        cashReceived={Number(cashReceived)}
        orderNumber={lastCompletedOrder ? parseInt(lastCompletedOrder.id.substring(0, 6), 16) : undefined}
    />
    <PaymentSuccessDialog
        open={isPaymentSuccessDialogOpen}
        onNewOrder={resetOrder}
        onPrintReceipt={() => {
            setPaymentSuccessDialogOpen(false);
            setReceiptDialogOpen(true);
        }}
        change={lastCompletedOrder?.paymentMethod === 'cash' ? change : undefined}
    />
    <Dialog open={isCashDialogOpen} onOpenChange={setCashDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Pembayaran Tunai</DialogTitle>
                <DialogDescription>
                    Masukkan jumlah uang yang diterima untuk menghitung kembalian.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="flex justify-between items-center text-lg font-bold">
                    <span>Total Belanja:</span>
                    <span>{formatCurrency(orderCalculations.total)}</span>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="cash-received">Uang Diterima (Rp)</Label>
                    <Input 
                        id="cash-received"
                        type="number"
                        placeholder="cth. 50000"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value === '' ? '' : Number(e.target.value))}
                        className="text-lg h-12"
                    />
                </div>
                <div className="flex justify-between items-center text-lg font-bold text-primary">
                    <span>Kembalian:</span>
                    <span>{change >= 0 ? formatCurrency(change) : '-'}</span>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setCashDialogOpen(false)}>Batal</Button>
                <Button 
                    onClick={() => handleProcessPayment('cash')}
                    disabled={isSubmitting || (typeof cashReceived === 'number' ? cashReceived : 0) < orderCalculations.total}
                >
                    Konfirmasi Pembayaran
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    <div className="grid md:grid-cols-10 gap-8 h-full">
      {/* Menu Items Column */}
      <div className="md:col-span-7 flex flex-col h-full">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm pt-4 pb-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Cari item menu..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            {/* Mobile Category Filter */}
            <div className="md:hidden">
              <Dialog open={isCategoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Tags className="h-5 w-5" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Filter Kategori</DialogTitle>
                  </DialogHeader>
                  <div className="flex flex-col gap-2 pt-4">
                    <Button
                      variant={!selectedCategory ? 'default' : 'ghost'}
                      className="justify-start"
                      onClick={() => { setSelectedCategory(null); setCategoryDialogOpen(false); }}
                    >
                      Semua Kategori
                    </Button>
                    {menuCategories.map((category) => (
                      <Button
                        key={category.id}
                        variant={selectedCategory === category.name ? 'default' : 'ghost'}
                        className="justify-start"
                        onClick={() => { setSelectedCategory(category.name); setCategoryDialogOpen(false); }}
                      >
                        {category.name}
                      </Button>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          
          {/* Desktop Category Filter */}
          <div className="hidden md:block pt-4 overflow-hidden">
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
                {menuCategories.map((category) => (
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

          <Separator className="mt-4" />
        </div>

        <div className="space-y-6 mt-4 pb-24 md:pb-0 flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="space-y-6">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i}>
                    <Skeleton className="h-8 w-1/3 mb-4" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {Array.from({ length: 4 }).map((_, j) => (
                        <Card key={j}>
                          <Skeleton className="h-32 w-full" />
                          <CardHeader className="p-3">
                            <Skeleton className="h-5 w-3/4 mb-2" />
                            <Skeleton className="h-4 w-1/2" />
                          </CardHeader>
                        </Card>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedCategories.map((category) => (
            <div key={category.id}>
                <h2 className="text-2xl font-semibold font-headline mb-4">{category.name}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredMenuItems
                    .filter((item) => item.category === category.name)
                    .map((item) => (
                    <div key={item.id} className="flex-shrink-0 w-full">
                        <Card className="flex flex-col overflow-hidden h-full cursor-pointer hover:border-primary transition-colors" onClick={() => handleAddItem(item)}>
                            <div className="relative h-32 w-full">
                            <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                data-ai-hint={item.imageHint}
                            />
                            </div>
                            <Separator />
                            <CardHeader className="p-3 flex-1">
                              <CardTitle className="text-base">{item.name}</CardTitle>
                              <CardDescription className="text-xs text-muted-foreground truncate">{item.description}</CardDescription>
                              <p className="text-sm font-semibold pt-1">{formatCurrency(item.price)}</p>
                            </CardHeader>
                        </Card>
                    </div>
                    ))}
                </div>
            </div>
            ))}
             {!isLoading && filteredMenuItems.length === 0 && (
                <div className="text-center py-10">
                    <p className="text-muted-foreground">Item menu tidak ditemukan.</p>
                </div>
            )}
        </div>
      </div>

      {/* Current Order Column (Desktop) */}
      <div className="hidden md:block md:col-span-3">
        <OrderSummaryComponent {...orderSummaryProps} />
      </div>


      {/* Floating Action Button for Mobile */}
      <div className="md:hidden fixed bottom-4 right-4 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button className="h-16 w-16 rounded-full shadow-lg" disabled={orderItems.length === 0}>
                <div className="flex flex-col items-center">
                    <ShoppingCart className="h-6 w-6" />
                    <span className="text-xs font-bold">{orderItems.reduce((acc, item) => acc + item.quantity, 0)} item</span>
                </div>
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-full max-h-[90vh] flex flex-col">
            <SheetHeader>
                <SheetTitle className="sr-only">Ringkasan Pesanan</SheetTitle>
            </SheetHeader>
            <OrderSummaryComponent {...orderSummaryProps} inSheet={true} />
          </SheetContent>
        </Sheet>
      </div>
    </div>
    </>
  );
}

    