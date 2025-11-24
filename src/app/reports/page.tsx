

"use client";

import * as React from "react";
import Link from "next/link";
import { addDays, format, isWithinInterval, eachDayOfInterval } from "date-fns";
import { DateRange } from "react-day-picker";
import { AreaChart as RechartsAreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

import { Calendar as CalendarIcon, FileText, Banknote, Receipt, Percent, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useBranch } from "@/hooks/use-branch";
import type { Order, MenuItem, Recipe, Ingredient, Expense, UserData } from "@/lib/types";
import { collection, onSnapshot, query, where, doc, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";


const reportCards = [
  {
    title: "Laporan Penjualan",
    description: "Analisis pendapatan harian, mingguan, dan bulanan.",
    icon: TrendingUp,
    link: "/reports/sales",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan Laba & Rugi",
    description: "Pantau profitabilitas bisnis Anda secara keseluruhan.",
    icon: FileText,
    link: "/reports/profit-loss",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan HPP / COGS",
    description: "Rincian biaya pokok penjualan untuk setiap item menu.",
    icon: Banknote,
    link: "/reports/cogs",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan Pajak & Servis",
    description: "Rekapitulasi pajak dan biaya servis yang terkumpul.",
    icon: Percent,
    link: "/reports/tax-service",
    cta: "Lihat Laporan",
  },
  {
    title: "Laporan Pengeluaran",
    description: "Catat dan lacak semua biaya operasional bisnis.",
    icon: Receipt,
    link: "/reports/expenses",
    cta: "Lihat Laporan",
  },
];

export default function ReportsPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: addDays(new Date(), -14),
    to: new Date(),
  });
  
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [recipes, setRecipes] = React.useState<Recipe[]>([]);
  const [ingredients, setIngredients] = React.useState<Ingredient[]>([]);
  const [expenses, setExpenses] = React.useState<Expense[]>([]);

  React.useEffect(() => {
    if (!user) return;
    const fetchTenantData = async () => {
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) return;
        const tenantId = (userDocSnap.data() as UserData).tenant_id;
        if (!tenantId) return;

        const collectionsToFetch = [
            { name: "menuItems", setter: setMenuItems },
            { name: "recipes", setter: setRecipes },
        ];
        
        const unsubs: (() => void)[] = [];

        collectionsToFetch.forEach(({ name, setter }) => {
            const q = query(collection(db, name), where("tenant_id", "==", tenantId));
            const unsub = onSnapshot(q, (snapshot) => {
                setter(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
            });
            unsubs.push(unsub);
        });
        return unsubs;
    };
    
    fetchTenantData().then(unsubs => {
        return () => unsubs?.forEach(unsub => unsub());
    });
  }, [user, db]);


  React.useEffect(() => {
    if (!activeBranch?.id) return;

    const collectionsToFetch = [
      { name: "orders", setter: setOrders, dateField: "createdAt" },
      { name: "ingredients", setter: setIngredients },
      { name: "expenses", setter: setExpenses, dateField: "date" },
    ];
    
    const unsubs: (() => void)[] = [];

    collectionsToFetch.forEach(({ name, setter, dateField }) => {
        let q;
        if (dateField && date?.from && date?.to) {
            q = query(
                collection(db, name), 
                where("branch_id", "==", activeBranch.id),
                where(dateField, ">=", date.from),
                where(dateField, "<=", date.to)
            );
        } else {
            q = query(collection(db, name), where("branch_id", "==", activeBranch.id));
        }

        const unsub = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => {
              const docData = doc.data();
              return { 
                id: doc.id, 
                ...docData,
                ...(docData.createdAt && { createdAt: docData.createdAt.toDate() }),
                ...(docData.date && { date: docData.date.toDate() }),
              } as any;
            });
            setter(data);
        });
        unsubs.push(unsub);
    });
    
    return () => unsubs.forEach(unsub => unsub());
  }, [activeBranch?.id, date, db]);


  const getMenuItem = (id: string): MenuItem | undefined => menuItems.find(i => i.id === id);
  const getRecipe = (id: string): Recipe | undefined => recipes.find(r => r.id === id);
  const getIngredient = (id: string): Ingredient | undefined => ingredients.find(i => i.id === id);

  const calculateCogsForMenuItem = (menuItem: MenuItem, quantity: number): number => {
    if (!menuItem.recipeId) return 0;
    const recipe = getRecipe(menuItem.recipeId);
    if (!recipe) return 0;
    
    const singleItemCogs = recipe.ingredients.reduce((total, recipeIngredient) => {
      const ingredient = getIngredient(recipeIngredient.ingredientId);
      if (ingredient && ingredient.cost_per_unit) {
        return total + (recipeIngredient.quantity * ingredient.cost_per_unit);
      }
      return total;
    }, 0);
    
    return singleItemCogs * quantity;
  }

  const { chartData, totals } = React.useMemo(() => {
    if (!date?.from || !date?.to || !activeBranch) {
      return { chartData: [], totals: { totalRevenue: 0, totalCogs: 0, grossProfit: 0, totalExpenses: 0, netProfit: 0 } };
    }

    const completedOrders = orders.filter(order => order.status === "completed");

    const dataByDay: { [key: string]: { revenue: number, cogs: number, expenses: number } } = {};
    const intervalDays = eachDayOfInterval({ start: date.from, end: date.to });
    
    intervalDays.forEach(day => {
        const dayKey = format(day, "yyyy-MM-dd");
        dataByDay[dayKey] = { revenue: 0, cogs: 0, expenses: 0 };
    });

    completedOrders.forEach((order) => {
      const dayKey = format(order.createdAt, "yyyy-MM-dd");
      if (dataByDay[dayKey]) {
        dataByDay[dayKey].revenue += order.subtotal;
        order.items.forEach((item) => {
            const menuItem = getMenuItem(item.menuItemId);
            if (menuItem) {
                const cogs = calculateCogsForMenuItem(menuItem, item.quantity);
                dataByDay[dayKey].cogs += cogs;
            }
        });
      }
    });

    expenses.forEach((expense) => {
        const dayKey = format(expense.date, "yyyy-MM-dd");
        if (dataByDay[dayKey]) {
            dataByDay[dayKey].expenses += expense.amount;
        }
    });
    
    const chartData = Object.keys(dataByDay).map(dayKey => {
        const { revenue, cogs, expenses } = dataByDay[dayKey];
        const grossProfit = revenue - cogs;
        const netProfit = grossProfit - expenses;
        return {
            date: format(new Date(dayKey), "MMM d"),
            Pendapatan: revenue,
            'Laba Kotor': grossProfit,
            'Laba Bersih': netProfit < 0 ? 0 : netProfit, // Don't show negative on this summary chart
        }
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const totalRevenue = Object.values(dataByDay).reduce((acc, day) => acc + day.revenue, 0);
    const totalCogs = Object.values(dataByDay).reduce((acc, day) => acc + day.cogs, 0);
    const totalExpenses = Object.values(dataByDay).reduce((acc, day) => acc + day.expenses, 0);
    const grossProfit = totalRevenue - totalCogs;
    const netProfit = grossProfit - totalExpenses;

    return { chartData, totals: { totalRevenue, totalCogs, grossProfit, totalExpenses, netProfit } };
  }, [date, activeBranch, orders, expenses, menuItems, ingredients, recipes]);


  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Laporan Keuangan
          </h1>
          <p className="text-muted-foreground">
            Pusat analisis dan laporan untuk bisnis Anda di <span className="font-semibold">{activeBranch?.name}</span>.
          </p>
        </div>
         <Popover>
            <PopoverTrigger asChild>
            <Button
                id="date"
                variant={"outline"}
                className={cn(
                "w-full sm:w-[300px] justify-start text-left font-normal",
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
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totals.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">Penjualan kotor dalam periode ini</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Laba Kotor</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totals.grossProfit)}</div>
            <p className="text-xs text-muted-foreground">Pendapatan dikurangi HPP</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Biaya Operasional</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totals.totalExpenses)}</div>
             <p className="text-xs text-muted-foreground">Total pengeluaran di luar HPP</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Laba Bersih</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totals.netProfit < 0 ? 'text-destructive' : ''}`}>{formatCurrency(totals.netProfit)}</div>
            <p className="text-xs text-muted-foreground">Laba akhir setelah semua biaya</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Grafik Ringkasan Keuangan</CardTitle>
          <CardDescription>
            Tren pendapatan, laba kotor, dan laba bersih selama periode yang dipilih.
          </CardDescription>
        </CardHeader>
        <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
                <RechartsAreaChart data={chartData}>
                    <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                         <linearGradient id="colorGrossProfit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${formatCurrency(value as number).slice(0,-4)}jt`} />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                        }}
                        formatter={(value, name) => [formatCurrency(value as number), name]}
                    />
                    <Area type="monotone" dataKey="Pendapatan" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="Laba Kotor" stroke="hsl(var(--accent))" fillOpacity={1} fill="url(#colorGrossProfit)" />
                    <Area type="monotone" dataKey="Laba Bersih" stroke="hsl(var(--chart-3))" fill="transparent" />
                </RechartsAreaChart>
            </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((card) => (
          <Card key={card.title} className="flex flex-col">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <div className="flex-shrink-0 pt-1">
                <card.icon className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <CardTitle className="font-headline text-lg">{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex-grow flex items-end">
              <Button asChild className="w-full">
                <Link href={card.link}>{card.cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
