
"use client";

import * as React from "react";
import { formatDistanceToNow } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { Order, OrderStatus, Table, MenuItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChefHat, Check, CheckCheck, Moon, Sun } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { useBranch } from "@/contexts/branch-context";

// Mock data is removed, we'll use empty arrays as placeholders
const mockOrders: Order[] = [];
const mockTables: Table[] = [];
const mockMenuItems: MenuItem[] = [];

const statusStyles: Record<OrderStatus, { variant: "secondary" | "outline"; className: string, icon: React.ReactNode }> = {
  pending: {
    variant: "secondary",
    className: "bg-yellow-100 border-yellow-300 dark:bg-yellow-900/50 dark:border-yellow-700",
    icon: <div className="h-3 w-3 rounded-full bg-yellow-500 animate-pulse" />,
  },
  "in-progress": {
    variant: "outline",
    className: "bg-blue-100 border-blue-300 dark:bg-blue-900/50 dark:border-blue-700",
    icon: <ChefHat className="h-4 w-4 text-blue-500 animate-bounce" />,
  },
  completed: {
    variant: "default",
    className: "",
    icon: null,
  },
  cancelled: {
    variant: "destructive",
    className: "",
    icon: null,
  },
};

function OrderCard({ order, onStatusChange }: { order: Order, onStatusChange: (id: string, status: OrderStatus) => void }) {
  const [timeAgo, setTimeAgo] = React.useState("");

  React.useEffect(() => {
    setTimeAgo(formatDistanceToNow(order.createdAt, { addSuffix: true }));
    const interval = setInterval(() => {
      setTimeAgo(formatDistanceToNow(order.createdAt, { addSuffix: true }));
    }, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [order.createdAt]);
  
  const tableName = order.tableId ? mockTables.find(t => t.id === order.tableId)?.name : 'Takeaway';
  
  const handleStartCooking = () => {
    onStatusChange(order.id, 'in-progress');
  }

  const handleCompleteOrder = () => {
    onStatusChange(order.id, 'completed');
  }

  return (
    <Card className={cn("flex flex-col h-full", statusStyles[order.status].className)}>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="text-2xl font-bold">{tableName}</CardTitle>
                <CardDescription>by {order.customerName}</CardDescription>
            </div>
             <Badge variant={statusStyles[order.status].variant} className="capitalize flex gap-2">
                {statusStyles[order.status].icon}
                {order.status.replace('-', ' ')}
            </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{timeAgo}</p>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        {order.items.map((item, index) => {
            const menuItem = mockMenuItems.find(mi => mi.id === item.menuItemId);
            return (
                <div key={item.id}>
                    <div className="flex justify-between items-center text-lg">
                        <p className="font-semibold">{menuItem?.name || "Unknown Item"}</p>
                        <p className="font-bold">x{item.quantity}</p>
                    </div>
                    {index < order.items.length - 1 && <Separator className="mt-2" />}
                </div>
            )
        })}
      </CardContent>
      <CardFooter>
        {order.status === 'pending' && (
            <Button className="w-full" onClick={handleStartCooking}>
                <ChefHat className="mr-2 h-4 w-4"/> Start Cooking
            </Button>
        )}
        {order.status === 'in-progress' && (
            <Button className="w-full" variant="default" onClick={handleCompleteOrder}>
                <CheckCheck className="mr-2 h-4 w-4"/> Mark as Completed
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}


export default function KitchenDisplayPage() {
    const { toast } = useToast();
    const { user } = useAuth();
    const { activeBranch } = useBranch();
    const router = useRouter();
    const [orders, setOrders] = React.useState<Order[]>([]);
    const [filter, setFilter] = React.useState<OrderStatus | 'all'>('all');
    const { setTheme, theme } = useTheme();
    
    // Simulate real-time updates
    React.useEffect(() => {
        if (user && !['owner', 'admin', 'barista', 'waiter'].includes(user.role)) {
            router.push('/dashboard');
        }

        if (activeBranch) {
            setOrders(mockOrders.filter(o => o.branch_id === activeBranch.id && (o.status === 'pending' || o.status === 'in-progress')));

            const interval = setInterval(() => {
                 const activeOrders = mockOrders.filter(o => o.branch_id === activeBranch.id && (o.status === 'pending' || o.status === 'in-progress'));
                 setOrders(prevOrders => {
                     if (JSON.stringify(prevOrders) !== JSON.stringify(activeOrders)) {
                        return activeOrders;
                     }
                     return prevOrders;
                 });
            }, 5000);

            return () => clearInterval(interval);
        }
    }, [user, router, activeBranch]);

    const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
        const orderIndex = mockOrders.findIndex(o => o.id === orderId);
        if (orderIndex !== -1) {
            mockOrders[orderIndex].status = newStatus;
            
            if (activeBranch) {
                const updatedOrders = mockOrders.filter(o => o.branch_id === activeBranch.id && (o.status === 'pending' || o.status === 'in-progress'));
                setOrders(updatedOrders);
            }
            
            toast({
                title: "Order Status Updated",
                description: `Order ${orderId.split('-')[0]} is now ${newStatus}.`,
            })
        }
    };

    const filteredOrders = React.useMemo(() => {
        return orders
            .filter(o => {
                if (filter === 'all') return true;
                return o.status === filter;
            })
            .sort((a,b) => a.createdAt.getTime() - b.createdAt.getTime());
    }, [orders, filter]);
    
  if (!user || !['owner', 'admin', 'barista', 'waiter'].includes(user.role)) {
    return <div className="flex h-screen items-center justify-center"><p>Access Denied</p></div>;
  }

  return (
    <main className="p-4 sm:p-6 lg:p-8">
        <div className="absolute top-4 right-4">
            <Button
                variant="outline"
                size="icon"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
                <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
            </Button>
        </div>
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight font-headline">
          Kitchen Display
        </h1>
        <p className="text-muted-foreground">
          Live orders for {activeBranch?.name}.
        </p>
      </div>

       <div className="flex justify-center mb-6">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as OrderStatus | 'all')} className="w-auto">
          <TabsList>
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="pending">Menunggu</TabsTrigger>
            <TabsTrigger value="in-progress">Dimasak</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filteredOrders.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredOrders.map(order => (
                <OrderCard key={order.id} order={order} onStatusChange={handleStatusChange} />
            ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
            <Check className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-semibold">All Orders Prepared!</h2>
            <p className="text-muted-foreground mt-2">No active orders for {activeBranch?.name}. Great job!</p>
        </div>
      )}
    </main>
  );
}
