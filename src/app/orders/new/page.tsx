"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PlusCircle, MinusCircle, X } from "lucide-react";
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
import { mockMenuItems, mockMenuCategories, mockTables } from "@/lib/mock-data";
import { useToast } from "@/hooks/use-toast";
import { useNotification } from "@/contexts/notification-context";
import { type MenuItem, type MenuCategory } from "@/lib/types";

type OrderItem = MenuItem & { quantity: number };

export default function NewOrderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addNotification } = useNotification();
  const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = React.useState("");
  const [tableId, setTableId] = React.useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);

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
    // In a real app, you would save this to your database.
    console.log("Submitting order:", { customerName, tableId, items: orderItems, total });
    
    // Simulate API call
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
    });

    setIsSubmitting(false);
    router.push("/orders");
  };
  
  const filteredCategories = React.useMemo(() => {
    if (!selectedCategory) {
      return mockMenuCategories;
    }
    return mockMenuCategories.filter(cat => cat.name === selectedCategory);
  }, [selectedCategory]);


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

        <div className="space-y-8">
            {filteredCategories.map((category) => (
            <div key={category.id}>
                <h2 className="text-2xl font-semibold font-headline mb-4">{category.name}</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {mockMenuItems
                    .filter((item) => item.category === category.name)
                    .map((item) => (
                    <Card key={item.id} className="flex flex-col overflow-hidden">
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
                        <p className="text-sm font-semibold">${item.price.toFixed(2)}</p>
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
                    ))}
                </div>
            </div>
            ))}
        </div>
      </div>

      {/* Current Order Column */}
      <div className="md:col-span-1">
        <Card className="sticky top-20">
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
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">${item.price.toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleRemoveItem(item.id)}>
                            <MinusCircle className="h-4 w-4" />
                        </Button>
                        <span className="font-bold w-4 text-center">{item.quantity}</span>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleAddItem(item)}>
                            <PlusCircle className="h-4 w-4" />
                        </Button>
                    </div>
                    <p className="font-semibold w-16 text-right">${(item.price * item.quantity).toFixed(2)}</p>
                     <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive/80" onClick={() => handleClearItem(item.id)}>
                        <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>

            <Separator />

            <div className="flex justify-between items-center text-xl font-bold">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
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
