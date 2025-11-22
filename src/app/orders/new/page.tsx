
"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PlusCircle, MinusCircle, X, Search } from "lucide-react";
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
import { mockMenuItems, mockMenuCategories, mockTables, mockIngredients, mockStockMovements, mockOrders, mockRecipes } from "@/lib/mock-data";
import { useToast } from "@/hooks/use-toast";
import { useNotification } from "@/contexts/notification-context";
import { type MenuItem, type MenuCategory, type Order } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

type OrderItem = MenuItem & { quantity: number };

export default function NewOrderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = React.useState("");
  const [tableId, setTableId] = React.useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [searchTerm, setSearchTerm] = React.useState("");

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
  
  const total = React.useMemo(() => {
    return orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [orderItems]);

  const handleSubmitOrder = async () => {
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

    setIsSubmitting(true);
    
    // In a real app, this would happen on the backend after successful payment.
    // For now, we simulate it here.
    const newOrderId = `order-${Date.now()}`;
    const newOrder: Order = {
        id: newOrderId,
        tenant_id: 'tenant-1',
        branch_id: 'branch-1',
        user_id: user!.id,
        customerName: customerName,
        status: 'pending', // Orders start as pending
        total: total,
        createdAt: new Date(),
        items: orderItems.map(oi => ({
            id: `oi-${oi.id}-${newOrderId}`,
            menuItemId: oi.id,
            quantity: oi.quantity,
            price: oi.price,
        })),
        tableId: tableId === 'takeaway' ? undefined : tableId,
    };
    
    // 1. DEDUCT STOCK and CREATE STOCK MOVEMENTS
    newOrder.items.forEach(orderItem => {
        const menuItem = mockMenuItems.find(mi => mi.id === orderItem.menuItemId);
        const recipe = mockRecipes.find(r => r.id === menuItem?.recipeId);

        if (recipe) {
            recipe.ingredients.forEach(recipeIngredient => {
                const ingredientIndex = mockIngredients.findIndex(ing => ing.id === recipeIngredient.ingredientId);
                if (ingredientIndex !== -1) {
                    const quantityToDeduct = recipeIngredient.quantity * orderItem.quantity;
                    mockIngredients[ingredientIndex].stock -= quantityToDeduct;

                    // Create stock movement record
                    mockStockMovements.unshift({
                        id: `sm-${Date.now()}-${recipeIngredient.ingredientId}`,
                        ingredientId: recipeIngredient.ingredientId,
                        userId: user!.id,
                        type: 'sale',
                        quantity: -quantityToDeduct,
                        createdAt: new Date(),
                        orderId: newOrderId,
                    });
                }
            });
        }
    });
    
    // Add the new order to the mock data
    mockOrders.unshift(newOrder);

    console.log("Submitting order:", newOrder);
    
    // Simulate API call latency
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: "Order Submitted",
      description: `New order for ${customerName} has been created successfully.`,
    });

    const selectedTable = mockTables.find(t => t.id === tableId);
    
    addNotification({
        id: `notif-${Date.now()}`,
        customerName: customerName,
        tableName: selectedTable?.name || 'Takeaway',
        read: false,
    });

    setIsSubmitting(false);
    router.push("/orders");
  };
  
  const filteredMenuItems = React.useMemo(() => {
    return mockMenuItems.filter(item => {
      const categoryMatch = !selectedCategory || item.category === selectedCategory;
      const searchMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      return categoryMatch && searchMatch;
    });
  }, [selectedCategory, searchTerm]);

  const displayedCategories = React.useMemo(() => {
    if (searchTerm && filteredMenuItems.length > 0) {
        const categoryNames = new Set(filteredMenuItems.map(item => item.category));
        return mockMenuCategories.filter(cat => categoryNames.has(cat.name));
    }
    if (selectedCategory) {
      return mockMenuCategories.filter(cat => cat.name === selectedCategory);
    }
    return mockMenuCategories;
  }, [selectedCategory, searchTerm, filteredMenuItems]);


  return (
    <div className="grid md:grid-cols-3 gap-8">
      {/* Menu Items Column */}
      <div className="md:col-span-2 space-y-6">
        <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">New Order</h1>
            <p className="text-muted-foreground">
                Select items from the menu to build the order.
            </p>
        </div>

        <div className="space-y-4">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search menu items..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="flex flex-wrap gap-2">
                <Button
                    variant={!selectedCategory ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(null)}
                >
                    All
                </Button>
                {mockMenuCategories.map((category) => (
                    <Button
                        key={category.id}
                        variant={selectedCategory === category.name ? 'default' : 'outline'}
                        onClick={() => setSelectedCategory(category.name)}
                    >
                        {category.name}
                    </Button>
                ))}
            </div>
        </div>

        <div className="space-y-8">
            {displayedCategories.map((category) => (
            <div key={category.id}>
                <h2 className="text-2xl font-semibold font-headline mb-4">{category.name}</h2>
                <div className="flex md:grid gap-4 overflow-x-auto md:overflow-visible md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 pb-4 -mb-4 pr-4">
                {filteredMenuItems
                    .filter((item) => item.category === category.name)
                    .map((item) => (
                    <div key={item.id} className="flex-shrink-0 w-48 md:w-auto">
                        <Card className="flex flex-col overflow-hidden h-full">
                            <div className="relative h-32 w-full">
                            <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                                data-ai-hint={item.imageHint}
                            />
                            </div>
                            <CardHeader className="p-3 flex-1">
                            <CardTitle className="text-base">{item.name}</CardTitle>
                            <p className="text-sm font-semibold">{formatCurrency(item.price)}</p>
                            </CardHeader>
                            <CardFooter className="p-2">
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => handleAddItem(item)}
                                >
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add to Order
                                </Button>
                            </CardFooter>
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
      </div>

      {/* Current Order Column */}
      <div className="md:col-span-1">
        <Card className="md:sticky md:top-20">
          <CardHeader>
            <CardTitle className="font-headline">Current Order</CardTitle>
            <CardDescription>Review and manage the items before submitting.</CardDescription>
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
                        {mockTables.map((table) => (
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

            <div className="flex justify-between items-center text-xl font-bold">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button className="w-full" onClick={handleSubmitOrder} disabled={isSubmitting || orderItems.length === 0}>
                {isSubmitting ? "Submitting..." : "Submit Order"}
            </Button>
            <Button variant="outline" className="w-full" onClick={() => router.back()}>Cancel</Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
