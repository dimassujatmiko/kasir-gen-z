
"use client";

import * as React from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { DollarSign, Users, ClipboardList, TrendingUp, PlusCircle } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { cn, formatCurrency } from "@/lib/utils";
import { OrderStatus, type Table, type Order } from "@/lib/types";
import { TableOrdersDialog } from "@/components/table-orders-dialog";
import { useBranch } from "@/contexts/branch-context";

// Mock data is removed, we'll use empty arrays as placeholders
const mockTables: Table[] = [];
const mockOrders: Order[] = [];

const initialChartData = [
  { day: "Mon", sales: 0 },
  { day: "Tue", sales: 0 },
  { day: "Wed", sales: 0 },
  { day: "Thu", sales: 0 },
  { day: "Fri", sales: 0 },
  { day: "Sat", sales: 0 },
  { day: "Sun", sales: 0 },
];

const chartConfig = {
  sales: {
    label: "Sales",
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
  const { activeBranch } = useBranch();
  const [chartData, setChartData] = React.useState(initialChartData);
  const [selectedTable, setSelectedTable] = React.useState<Table | null>(null);

  const branchOrders = React.useMemo(() => {
    return mockOrders.filter(o => o.branch_id === activeBranch?.id);
  }, [activeBranch]);

  const branchTables = React.useMemo(() => {
    return mockTables.filter(t => t.branch_id === activeBranch?.id);
  }, [activeBranch]);

  const getTableOrders = (tableId: string) => {
    return branchOrders.filter(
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

  React.useEffect(() => {
    // Generate chart data on the client to avoid hydration mismatch
    const generateData = () => [
      { day: "Mon", sales: Math.floor(Math.random() * 2000000) + 500000 },
      { day: "Tue", sales: Math.floor(Math.random() * 2000000) + 500000 },
      { day: "Wed", sales: Math.floor(Math.random() * 2000000) + 500000 },
      { day: "Thu", sales: Math.floor(Math.random() * 2000000) + 500000 },
      { day: "Fri", sales: Math.floor(Math.random() * 2000000) + 500000 },
      { day: "Sat", sales: Math.floor(Math.random() * 2000000) + 1500000 },
      { day: "Sun", sales: Math.floor(Math.random() * 2000000) + 1200000 },
    ];
    setChartData(generateData());
  }, []);
  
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
            Welcome, {user?.name.split(' ')[0]}!
          </h1>
          <p className="text-muted-foreground">
            Here's a look at your coffee shop's performance.
          </p>
        </div>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Today's Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(1234567)}</div>
            <p className="text-xs text-muted-foreground">
              +15.2% from yesterday
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+25</div>
            <p className="text-xs text-muted-foreground">
              +8.1% from last week
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Orders Pending</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{branchOrders.filter(o => o.status === 'pending').length}</div>
            <p className="text-xs text-muted-foreground">
              For {activeBranch?.name}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Order Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(147500)}</div>
            <p className="text-xs text-muted-foreground">
              -1.5% from yesterday
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Table Layout</CardTitle>
                <CardDescription>
                Current status of all tables for {activeBranch?.name}.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {branchTables.map((table) => {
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
                        <p className="text-sm capitalize">{status === 'empty' ? `${table.capacity} seats` : status.replace('-', ' ')}</p>
                    </div>
                    );
                })}
                </div>
                 {branchTables.length === 0 && (
                    <div className="text-center py-10">
                        <p className="text-muted-foreground">No tables found for this branch.</p>
                    </div>
                )}
            </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Weekly Sales</CardTitle>
            <CardDescription>
              A summary of sales for {activeBranch?.name} over the last 7 days.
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
