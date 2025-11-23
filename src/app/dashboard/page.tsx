
"use client";

import * as React from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { DollarSign, UserCheck, ClipboardList, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useAuth } from "@/contexts/auth-context";
import { cn, formatCurrency } from "@/lib/utils";
import { OrderStatus, type Table, type Order, type MenuItem } from "@/lib/types";
import { TableOrdersDialog } from "@/components/table-orders-dialog";
import { useBranch } from "@/contexts/branch-context";
import { isToday, subDays, format, eachDayOfInterval } from "date-fns";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { useFirestore } from "@/firebase";

const chartConfig = {
  sales: {
    label: "Penjualan",
    color: "hsl(var(--primary))",
  },
};

const statusColor: Record<OrderStatus | 'empty', string> = {
  "pending": "bg-accent text-accent-foreground hover:bg-accent/80 cursor-pointer",
  "in-progress": "bg-primary text-primary-foreground hover:bg-primary/80 cursor-pointer",
  "completed": "bg-muted text-muted-foreground",
  "cancelled": "bg-muted text-muted-foreground",
  "empty": "bg-muted text-muted-foreground",
}

export default function DashboardPage() {
  const { user } = useAuth();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [selectedTable, setSelectedTable] = React.useState<Table | null>(null);

  const [tables, setTables] = React.useState<Table[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [mockMenuItems, setMockMenuItems] = React.useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);


  React.useEffect(() => {
    if (!activeBranch) {
        setIsLoading(false);
        return;
    };

    setIsLoading(true);
    const tablesQuery = query(collection(db, "tables"), where("branch_id", "==", activeBranch.id));
    const ordersQuery = query(collection(db, "orders"), where("branch_id", "==", activeBranch.id));

    
    const unsubTables = onSnapshot(tablesQuery, (querySnapshot) => {
      const tablesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Table));
      setTables(tablesData);
      if(!isLoading) setIsLoading(false);
    }, (error) => {
      console.error("Error fetching tables:", error);
      setIsLoading(false);
    });

    const unsubOrders = onSnapshot(ordersQuery, (querySnapshot) => {
      const ordersData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { id: doc.id, ...data, createdAt: data.createdAt.toDate() } as Order
      });
      setOrders(ordersData);
      setIsLoading(false);
    }, (error) => {
        console.error("Error fetching orders:", error);
        setIsLoading(false);
    });

    return () => {
      unsubTables();
      unsubOrders();
    };
  }, [activeBranch, db]);


  const dashboardStats = React.useMemo(() => {
    const today = new Date();
    const todaysOrders = orders.filter(o => isToday(o.createdAt) && o.status === 'completed');
    
    const revenue = todaysOrders.reduce((acc, order) => acc + order.total, 0);
    const customers = new Set(todaysOrders.map(o => o.customerName)).size;
    const avgOrderValue = todaysOrders.length > 0 ? revenue / todaysOrders.length : 0;

    return { revenue, customers, avgOrderValue };
  }, [orders]);

  const chartData = React.useMemo(() => {
    const today = new Date();
    const last7Days = eachDayOfInterval({
      start: subDays(today, 6),
      end: today,
    });
    
    const salesByDay = last7Days.map(day => {
      const dayStr = format(day, 'EEE');
      const total = orders
        .filter(order => format(order.createdAt, 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd') && order.status === 'completed')
        .reduce((sum, order) => sum + order.total, 0);
      return { day: dayStr, sales: total };
    });

    return salesByDay;
  }, [orders]);


  const getTableOrders = (tableId: string) => {
    return orders.filter(
      (order) => order.tableId === tableId && (order.status === "in-progress" || order.status === "pending")
    );
  }

  const getTableStatus = (tableOrders: Order[]) => {
    if (tableOrders.length === 0) return "empty";
    if (tableOrders.some(order => order.status === 'in-progress')) return "in-progress";
    return "pending";
  }

  const handleTableClick = (table: Table, status: OrderStatus | 'empty') => {
    if (status !== 'empty') {
      setSelectedTable(table);
    }
  }

  const selectedTableOrders = selectedTable ? getTableOrders(selectedTable.id).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()) : [];

  return (
    <>
    <TableOrdersDialog 
        table={selectedTable}
        orders={selectedTableOrders}
        open={!!selectedTable}
        onOpenChange={(open) => {
            if (!open) {
                setSelectedTable(null);
            }
        }}
    />
    <div className="flex-1 space-y-8">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Selamat Datang, {user?.name.split(' ')[0]}!
          </h1>
          <p className="text-muted-foreground">
            Berikut adalah ringkasan performa coffee shop Anda.
          </p>
        </div>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pendapatan Hari Ini
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(dashboardStats.revenue)}</div>
            <p className="text-xs text-muted-foreground">
              Dari {dashboardStats.customers} pelanggan
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pelanggan Hari Ini</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{dashboardStats.customers}</div>
            <p className="text-xs text-muted-foreground">
              Pelanggan hari ini
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pesanan Tertunda</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orders.filter(o => o.status === 'pending').length}</div>
            <p className="text-xs text-muted-foreground">
              Untuk {activeBranch?.name}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rata-rata Pesanan</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(dashboardStats.avgOrderValue)}</div>
            <p className="text-xs text-muted-foreground">
              Berdasarkan penjualan hari ini
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Tata Letak Meja</CardTitle>
                <CardDescription>
                Status terkini semua meja di {activeBranch?.name}.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {tables.map((table) => {
                    const tableOrders = getTableOrders(table.id);
                    const status = getTableStatus(tableOrders);
                    return (
                    <div
                        key={table.id}
                        onClick={() => handleTableClick(table, status)}
                        className={cn(
                            "rounded-lg p-4 flex flex-col items-center justify-center aspect-square transition-colors",
                            statusColor[status]
                        )}
                    >
                        <p className="font-bold text-lg">{table.name}</p>
                        <p className="text-sm capitalize">{status === 'empty' ? `${table.capacity} kursi` : status.replace('-', ' ')}</p>
                    </div>
                    );
                })}
                </div>
                 {tables.length === 0 && (
                    <div className="text-center py-10">
                        <p className="text-muted-foreground">Tidak ada meja untuk cabang ini.</p>
                    </div>
                )}
            </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Penjualan Mingguan</CardTitle>
            <CardDescription>
              Ringkasan penjualan untuk {activeBranch?.name} selama 7 hari terakhir.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <BarChart data={chartData} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  tickFormatter={(value) => formatCurrency(value as number).slice(0, -4) + 'jt'}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent indicator="dot" formatter={(value) => formatCurrency(value as number)}/>}
                />
                <Bar dataKey="sales" fill="var(--color-sales)" radius={8} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

    </div>
    </>
  );
}
