

"use client";

import * as React from "react";
import { addDays, format, isWithinInterval } from "date-fns";
import { Calendar as CalendarIcon, Package, TrendingUp, Users } from "lucide-react";
import { DateRange } from "react-day-picker";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Order, OrderStatus, MenuItem, UserData } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { useUser, useFirestore } from "@/firebase";
import { collection, onSnapshot, query, where, orderBy, doc, getDoc } from "firebase/firestore";

const statusVariant: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  "in-progress": "outline",
  completed: "default",
  cancelled: "destructive",
};

export default function SalesReportPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: addDays(new Date(), -7),
    to: new Date(),
  });
  
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  
  React.useEffect(() => {
    if (!activeBranch?.id || !date?.from || !date?.to) return;
    
    const q = query(
      collection(db, "orders"), 
      where("branch_id", "==", activeBranch.id),
      where("createdAt", ">=", date.from),
      where("createdAt", "<=", date.to),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
        } as Order;
      });
      setOrders(fetchedOrders);
    });

    return () => unsubscribe();
  }, [activeBranch?.id, date, db]);

  React.useEffect(() => {
    if (!user) return;
    const fetchTenantData = async () => {
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) return;
        const tenantId = (userDocSnap.data() as UserData).tenant_id;
        if (!tenantId) return;

        const q = query(collection(db, "menuItems"), where("tenant_id", "==", tenantId));
        const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetchedItems = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuItem));
        setMenuItems(fetchedItems);
        });
        return unsubscribe;
    }

    fetchTenantData().then(unsub => {
        if (unsub) return () => unsub();
    });

  }, [user, db]);


  const completedOrders = React.useMemo(() => {
    return orders.filter(order => order.status === "completed");
  }, [orders]);

  const salesData = React.useMemo(() => {
    const salesByDay: { [key: string]: number } = {};
    completedOrders.forEach((order) => {
      const day = format(order.createdAt, "MMM d");
      if (!salesByDay[day]) {
        salesByDay[day] = 0;
      }
      salesByDay[day] += order.total;
    });

    if (!date?.from || !date?.to) return [];
    
    // Ensure all days in the range are present, even if they have 0 sales
    let day = new Date(date.from);
    while (day <= date.to) {
        const dayStr = format(day, "MMM d");
        if (!salesByDay[dayStr]) {
            salesByDay[dayStr] = 0;
        }
        day.setDate(day.getDate() + 1);
    }

    const sortedDays = Object.keys(salesByDay).sort(
        (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );

    return sortedDays.map((day) => ({
      name: day,
      total: salesByDay[day],
    }));
  }, [completedOrders, date]);

  const topSellingItems = React.useMemo(() => {
    const itemCounts: { [key: string]: { name: string; quantity: number } } = {};
    completedOrders.forEach((order) => {
      order.items.forEach((item) => {
        if (!itemCounts[item.menuItemId]) {
          const menuItem = menuItems.find((mi) => mi.id === item.menuItemId);
          itemCounts[item.menuItemId] = { name: menuItem?.name || "Tidak Diketahui", quantity: 0 };
        }
        itemCounts[item.menuItemId].quantity += item.quantity;
      });
    });
    return Object.values(itemCounts)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [completedOrders, menuItems]);

  const totalRevenue = React.useMemo(
    () => completedOrders.reduce((acc, order) => acc + order.total, 0),
    [completedOrders]
  );
  const totalOrders = completedOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Laporan Penjualan
          </h1>
          <p className="text-muted-foreground">
            Analisis penjualan untuk cabang <span className="font-semibold">{activeBranch?.name}</span>.
          </p>
        </div>
        <div className={cn("grid gap-2")}>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={"outline"}
                className={cn(
                  "w-[300px] justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date?.from ? (
                  date.to ? (
                    <>
                      {format(date.from, "LLL dd, y")} -{" "}
                      {format(date.to, "LLL dd, y")}
                    </>
                  ) : (
                    format(date.from, "LLL dd, y")
                  )
                ) : (
                  <span>Pilih rentang tanggal</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(totalRevenue)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total dari {totalOrders} pesanan selesai
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pesanan Selesai</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{totalOrders}</div>
            <p className="text-xs text-muted-foreground">
              Dalam periode yang dipilih
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rata-rata Order</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(avgOrderValue)}
            </div>
            <p className="text-xs text-muted-foreground">
              Nilai rata-rata per pesanan
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Grafik Penjualan</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#888888" fontSize={12} />
                <YAxis
                  stroke="#888888"
                  fontSize={12}
                  tickFormatter={(value) => formatCurrency(value as number)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                  }}
                  formatter={(value) => [formatCurrency(value as number), 'Total']}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Menu Terlaris</CardTitle>
            <CardDescription>
              5 item menu terlaris dalam periode ini.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Menu</TableHead>
                  <TableHead className="text-right">Terjual</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topSellingItems.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                  </TableRow>
                ))}
                 {topSellingItems.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={2} className="text-center h-24">
                            Tidak ada item terlaris.
                        </TableCell>
                    </TableRow>
                 )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      
       <Card>
        <CardHeader>
          <CardTitle>Rincian Pesanan</CardTitle>
          <CardDescription>
            Semua pesanan yang selesai dalam periode yang dipilih.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No. Pesanan</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {completedOrders.map((order, index) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">#{orders.length - index}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>{format(order.createdAt, 'PP')}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[order.status]}>{order.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(order.total)}</TableCell>
                </TableRow>
              ))}
               {completedOrders.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">
                            Tidak ada pesanan.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
