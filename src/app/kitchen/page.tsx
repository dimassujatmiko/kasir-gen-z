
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
import type { Order, OrderStatus, Table, MenuItem, UserData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChefHat, Check, CheckCheck, Moon, Sun } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useBranch } from "@/hooks/use-branch";
import { collection, doc, onSnapshot, query, updateDoc, where, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";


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

function OrderCard({ order, onStatusChange, tables, menuItems }: { order: Order, onStatusChange: (id: string, status: OrderStatus) => void, tables: Table[], menuItems: MenuItem[] }) {
  const [timeAgo, setTimeAgo] = React.useState("");

  React.useEffect(() => {
    setTimeAgo(formatDistanceToNow(order.createdAt, { addSuffix: true }));
    const interval = setInterval(() => {
      setTimeAgo(formatDistanceToNow(order.createdAt, { addSuffix: true }));
    }, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [order.createdAt]);
  
  const tableName = order.tableId ? tables.find(t => t.id === order.tableId)?.name : 'Bawa Pulang';
  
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
                <CardTitle className="text-xl md:text-2xl font-bold">{tableName}</CardTitle>
                <CardDescription>oleh {order.customerName}</CardDescription>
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
            const menuItem = menuItems.find(mi => mi.id === item.menuItemId);
            return (
                <div key={`${item.menuItemId}-${index}`}>
                    <div className="flex justify-between items-center text-lg">
                        <p className="font-semibold">{menuItem?.name || item.name || "Item Tidak Dikenal"}</p>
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
                <ChefHat className="mr-2 h-4 w-4"/> Mulai Masak
            </Button>
        )}
        {order.status === 'in-progress' && (
            <Button className="w-full" variant="default" onClick={handleCompleteOrder}>
                <CheckCheck className="mr-2 h-4 w-4"/> Tandai Selesai
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}


export default function KitchenDisplayPage() {
    const { toast } = useToast();
    const { user } = useUser();
    const db = useFirestore();
    const { activeBranch } = useBranch();
    const router = useRouter();
    const [orders, setOrders] = React.useState<Order[]>([]);
    const [tables, setTables] = React.useState<Table[]>([]);
    const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
    const [filter, setFilter] = React.useState<OrderStatus | 'all'>('all');
    const { setTheme, theme } = useTheme();
    const audioRef = React.useRef<HTMLAudioElement>(null);
    const prevOrderIds = React.useRef<Set<string>>(new Set());

    React.useEffect(() => {
        if (user && !['owner', 'admin', 'barista', 'waiter'].includes(user.role)) {
            router.push('/dashboard');
        }
    }, [user, router]);
    
    React.useEffect(() => {
      if (!user || !activeBranch?.id) return;
        const fetchTenantData = async () => {
            const userDocRef = doc(db, "users", user.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (!userDocSnap.exists()) return;

            const tenantId = (userDocSnap.data() as UserData).tenant_id;
            if (!tenantId) return;

            const unsubs: (()=>void)[] = [];

            // Listen for active orders
            const ordersQuery = query(
                collection(db, "orders"),
                where("branch_id", "==", activeBranch.id),
                where("status", "in", ["pending", "in-progress"])
            );
            const unsubOrders = onSnapshot(ordersQuery, (snapshot) => {
                const fetchedOrders = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return { id: doc.id, ...data, createdAt: data.createdAt.toDate() } as Order;
                });
                setOrders(fetchedOrders);
            });
            unsubs.push(unsubOrders);

            // Fetch tables for the branch
            const tablesQuery = query(collection(db, "tables"), where("branch_id", "==", activeBranch.id));
            const unsubTables = onSnapshot(tablesQuery, (snapshot) => {
                setTables(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Table)));
            });
            unsubs.push(unsubTables);

            // Fetch all menu items for the tenant
            const menuItemsQuery = query(collection(db, "menuItems"), where("tenant_id", "==", tenantId));
            const unsubMenuItems = onSnapshot(menuItemsQuery, (snapshot) => {
                setMenuItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuItem)));
            });
            unsubs.push(unsubMenuItems);

            return unsubs;
        }

        fetchTenantData().then(unsubs => {
            return () => unsubs?.forEach(unsub => unsub());
        })
    }, [user, activeBranch?.id, db]);

    
    React.useEffect(() => {
      const currentPendingOrderIds = new Set(
        orders.filter(o => o.status === 'pending').map(o => o.id)
      );

      if (prevOrderIds.current.size > 0) { // Don't play sound on initial load
        const newOrders = [...currentPendingOrderIds].filter(id => !prevOrderIds.current.has(id));
        if (newOrders.length > 0) {
          audioRef.current?.play().catch(error => console.error("Gagal memutar suara:", error));
        }
      }

      prevOrderIds.current = currentPendingOrderIds;

    }, [orders]);


    const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
        try {
            const orderRef = doc(db, "orders", orderId);
            await updateDoc(orderRef, { status: newStatus });
            
            toast({
                title: "Status Pesanan Diperbarui",
                description: `Pesanan ${orderId.substring(0,6)}... sekarang ${newStatus.replace('-', ' ')}.`,
            })
        } catch (error) {
            console.error("Error updating order status: ", error);
             toast({
                variant: "destructive",
                title: "Gagal Memperbarui Status",
                description: "Terjadi kesalahan saat memperbarui status pesanan.",
            })
        }
    };

    const filteredOrders = React.useMemo(() => {
        return orders
            .filter(o => {
                if (filter === 'all') return o.status === 'pending' || o.status === 'in-progress';
                return o.status === filter;
            })
            .sort((a,b) => a.createdAt.getTime() - b.createdAt.getTime());
    }, [orders, filter]);
    
  if (!user || !['owner', 'admin', 'barista', 'waiter'].includes(user.role)) {
    return <div className="flex h-screen items-center justify-center"><p>Akses Ditolak</p></div>;
  }

  return (
    <main className="p-2 sm:p-4">
      <audio ref={audioRef} src="/notification.mp3" preload="auto"></audio>
        <div className="absolute top-4 right-4 hidden sm:block">
            <Button
                variant="outline"
                size="icon"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
                <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Ganti tema</span>
            </Button>
        </div>
      <div className="mb-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Tampilan Dapur
        </h1>
        <p className="text-muted-foreground">
          Pesanan langsung untuk {activeBranch?.name}.
        </p>
      </div>

       <div className="flex justify-center mb-4">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as OrderStatus | 'all')} className="w-auto">
          <TabsList>
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="pending">Menunggu</TabsTrigger>
            <TabsTrigger value="in-progress">Dimasak</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filteredOrders.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {filteredOrders.map(order => (
                <OrderCard key={order.id} order={order} onStatusChange={handleStatusChange} tables={tables} menuItems={menuItems} />
            ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
            <Check className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-semibold">Semua Pesanan Selesai!</h2>
            <p className="text-muted-foreground mt-2">Tidak ada pesanan aktif untuk {activeBranch?.name}. Kerja bagus!</p>
        </div>
      )}
    </main>
  );
}
