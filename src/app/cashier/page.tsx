
"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PlusCircle, MinusCircle, X, Search, CreditCard, Landmark, CircleDollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useNotification } from "@/contexts/notification-context";
import { type MenuItem, type MenuCategory, type Order, type Table, type Ingredient, type Recipe, type StockMovement } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useBranch } from "@/contexts/branch-context";

type OrderItem = MenuItem & { quantity: number };

const TAX_RATE = 0.11; // 11% PPN
const SERVICE_RATE = 0.05; // 5% service charge

export default function CashierPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const { addNotification } = useNotification();
  
  const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = React.useState("");
  const [tableId, setTableId] = React.useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  
  const [mockMenuItems, setMockMenuItems] = React.useState<MenuItem[]>([]);
  const [mockMenuCategories, setMockMenuCategories] = React.useState<MenuCategory[]>([]);
  const [mockTables, setMockTables] = React.useState<Table[]>([]);
  const [mockIngredients, setMockIngredients] = React.useState<Ingredient[]>([]);
  const [mockStockMovements, setMockStockMovements] = React.useState<StockMovement[]>([]);
  const [mockOrders, setMockOrders] = React.useState<Order[]>([]);
  const [mockRecipes, setMockRecipes] = React.useState<Recipe[]>([]);


  const branchTables = React.useMemo(() => {
    if (!activeBranch) return [];
    return mockTables.filter(t => t.branch_id === activeBranch.id);
  }, [activeBranch, mockTables]);

  React.useEffect(() => {
    if (user && user.role !== 'owner' && user.role !== 'admin' && user.role !== 'kasir') {
      router.push('/dashboard');
    }
  }, [user, router]);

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

  const handleSubmitOrder = async (paymentMethod: 'cash' | 'card' | 'qris') => {
    if (!customerName) {
        toast({
            variant: "destructive",
            title: "Validation Error",
            description: "Customer name is required.",
        });
        return;
    }
    if (orderItems.length === 0) {
        toast({
            variant: "destructive",
            title: "Validation Error",
            description: "Cannot submit an empty order.",
        });
        return;
    }
     if (!activeBranch) {
        toast({
            variant: "destructive",
            title: "Branch Error",
            description: "No active branch selected.",
        });
        return;
    }

    setIsSubmitting(true);
    
    const newOrderId = `order-${Date.now()}`;
    const newOrder: Order = {
        id: newOrderId,
        tenant_id: 'tenant-1',
        branch_id: activeBranch.id,
        user_id: user!.id,
        customerName: customerName,
        status: 'pending',
        subtotal: orderCalculations.subtotal,
        tax: orderCalculations.tax,
        serviceCharge: orderCalculations.serviceCharge,
        total: orderCalculations.total,
        createdAt: new Date(),
        items: orderItems.map(oi => ({
            id: `oi-${oi.id}-${newOrderId}`,
            menuItemId: oi.id,
            quantity: oi.quantity,
            price: oi.price,
        })),
        tableId: tableId === 'takeaway' ? undefined : tableId,
    };
    
    // In a real app, this logic would be handled by a backend service or serverless function
    // For now, we are just logging it and not persisting the changes
    console.log("New Order Payload:", newOrder);

    console.log(`Submitting order with ${paymentMethod} payment:`, newOrder);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: "Order Submitted",
      description: `New order for ${customerName} has been created successfully.`,
    });

    const selectedTable = branchTables.find(t => t.id === tableId);
    
    addNotification({
        id: `notif-${Date.now()}`,
        customerName: customerName,
        tableName: selectedTable?.name || 'Takeaway',
        read: false,
    });

    setIsSubmitting(false);
    // Reset form
    setOrderItems([]);
    setCustomerName("");
    setTableId(undefined);
  };
  
  const filteredMenuItems = React.useMemo(() => {
    return mockMenuItems.filter(item => {
      const categoryMatch = !selectedCategory || item.category === selectedCategory;
      const searchMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      if (activeBranch?.id === 'branch-2') {
         return categoryMatch && searchMatch;
      }
      return item.category !== 'Juice' && categoryMatch && searchMatch;
    });
  }, [selectedCategory, searchTerm, activeBranch, mockMenuItems]);

  const displayedCategories = React.useMemo(() => {
    const categoryNames = new Set(filteredMenuItems.map(item => item.category));
    return mockMenuCategories.filter(cat => categoryNames.has(cat.name));
  }, [filteredMenuItems, mockMenuCategories]);

  if (!user || (user.role !== 'owner' && user.role !== 'admin' && user.role !== 'kasir')) {
    return <div className="flex h-full items-center justify-center"><p>Access Denied</p></div>;
  }

  return (
    <div className="grid md:grid-cols-3 gap-8">
      {/* Menu Items Column */}
      <div className="md:col-span-2 space-y-6">
        <div className="flex items-center gap-4">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search menu items..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <Select onValueChange={(value) => setSelectedCategory(value === 'all' ? null : value)} value={selectedCategory || 'all'}>
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {mockMenuCategories.map((category) => (
                        <SelectItem key={category.id} value={category.name}>
                            {category.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>

        <ScrollArea className="h-[calc(100vh-12rem)] pr-4">
          <div className="space-y-8">
              {displayedCategories.map((category) => (
              <div key={category.id}>
                  <h2 className="text-2xl font-semibold font-headline mb-4">{category.name}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                                  sizes="(max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                                  data-ai-hint={item.imageHint}
                              />
                              </div>
                              <CardHeader className="p-3 flex-1">
                              <CardTitle className="text-base">{item.name}</CardTitle>
                              <p className="text-sm font-semibold">{formatCurrency(item.price)}</p>
                              </CardHeader>
                          </Card>
                      </div>
                      ))}
                  </div>
              </div>
              ))}
               {filteredMenuItems.length === 0 && (
                  <div className="text-center py-10">
                      <p className="text-muted-foreground">No menu items found.</p>
                  </div>
              )}
          </div>
        </ScrollArea>
      </div>

      {/* Current Order Column */}
      <div className="md:col-span-1">
        <Card className="md:sticky md:top-6">
          <CardHeader>
            <CardTitle className="font-headline">Current Order</CardTitle>
            <CardDescription>Manage items for {activeBranch?.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
                <Input 
                    placeholder="Customer Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                />
                <Select onValueChange={setTableId} value={tableId}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select Table (or Takeaway)" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="takeaway">Takeaway</SelectItem>
                        {branchTables.map((table) => (
                            <SelectItem key={table.id} value={table.id}>
                                {table.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            
            <Separator />
            
            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
              {orderItems.length === 0 ? (
                 <p className="text-muted-foreground text-center py-8">No items in order yet.</p>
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
                    <p className="font-semibold w-24 text-right">{formatCurrency(item.price * item.quantity)}</p>
                     <Button size="icon" variant="ghost" className="rounded-full text-destructive hover:text-destructive/80 h-10 w-10" onClick={() => handleClearItem(item.id)}>
                        <X className="h-5 w-5" />
                    </Button>
                  </div>
                ))
              )}
            </div>

            <Separator />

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
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
             <p className="text-sm text-muted-foreground mb-2">Pilih Metode Pembayaran</p>
             <div className="grid grid-cols-3 gap-2 w-full">
                <Button variant="outline" onClick={() => handleSubmitOrder('cash')} disabled={isSubmitting || orderItems.length === 0}>
                    <CircleDollarSign className="mr-2 h-4 w-4"/> Cash
                </Button>
                <Button variant="outline" onClick={() => handleSubmitOrder('card')} disabled={isSubmitting || orderItems.length === 0}>
                    <CreditCard className="mr-2 h-4 w-4"/> Card
                </Button>
                 <Button variant="outline" onClick={() => handleSubmitOrder('qris')} disabled={isSubmitting || orderItems.length === 0}>
                    <Landmark className="mr-2 h-4 w-4"/> QRIS
                </Button>
             </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

    
