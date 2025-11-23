
"use client";

import * as React from "react";
import { addDays, format, isWithinInterval } from "date-fns";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarIcon, DollarSign, TrendingUp, TrendingDown, Percent } from "lucide-react";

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
import type { Order, MenuItem, Recipe, Ingredient, Expense } from "@/lib/types";
import { useBranch } from "@/contexts/branch-context";

interface ProfitabilityDetails {
    menuItemId: string;
    name: string;
    quantitySold: number;
    totalRevenue: number;
    totalCogs: number;
    grossProfit: number;
}

export default function ProfitLossPage() {
  const { activeBranch } = useBranch();
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });
  
  const [mockOrders, setMockOrders] = React.useState<Order[]>([]);
  const [mockMenuItems, setMockMenuItems] = React.useState<MenuItem[]>([]);
  const [mockRecipes, setMockRecipes] = React.useState<Recipe[]>([]);
  const [mockIngredients, setMockIngredients] = React.useState<Ingredient[]>([]);
  const [mockExpenses, setMockExpenses] = React.useState<Expense[]>([]);

  const branchIngredients = React.useMemo(() => {
    return mockIngredients.filter(i => i.branch_id === activeBranch?.id);
  }, [activeBranch, mockIngredients]);

  const getMenuItem = (id: string): MenuItem | undefined => mockMenuItems.find(i => i.id === id);
  const getRecipe = (id: string): Recipe | undefined => mockRecipes.find(r => r.id === id);
  const getIngredient = (id: string): Ingredient | undefined => branchIngredients.find(i => i.id === id);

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

  const reportData = React.useMemo(() => {
    if (!date?.from || !date?.to || !activeBranch) {
        return {
            totalRevenue: 0,
            totalCogs: 0,
            grossProfit: 0,
            totalExpenses: 0,
            netProfit: 0,
            profitabilityDetails: [],
        }
    };
    
    const filteredOrders = mockOrders.filter(
      (order) =>
        order.branch_id === activeBranch.id &&
        isWithinInterval(order.createdAt, { start: date.from!, end: date.to! }) &&
        order.status === "completed"
    );

    const filteredExpenses = mockExpenses.filter(
         (expense) =>
        expense.branch_id === activeBranch.id &&
        isWithinInterval(expense.date, { start: date.from!, end: date.to! })
    );

    let totalRevenue = 0;
    let totalCogs = 0;
    const itemDetails: { [key: string]: ProfitabilityDetails } = {};

    filteredOrders.forEach((order) => {
        totalRevenue += order.subtotal; // Use subtotal for revenue calculation
        order.items.forEach((item) => {
            const menuItem = getMenuItem(item.menuItemId);
            if (menuItem) {
                const cogs = calculateCogsForMenuItem(menuItem, item.quantity);
                totalCogs += cogs;

                if (!itemDetails[item.menuItemId]) {
                    itemDetails[item.menuItemId] = {
                        menuItemId: item.menuItemId,
                        name: menuItem.name,
                        quantitySold: 0,
                        totalRevenue: 0,
                        totalCogs: 0,
                        grossProfit: 0,
                    };
                }
                itemDetails[item.menuItemId].quantitySold += item.quantity;
                itemDetails[item.menuItemId].totalRevenue += item.price * item.quantity;
                itemDetails[item.menuItemId].totalCogs += cogs;
            }
        });
    });
    
    const totalExpenses = filteredExpenses.reduce((acc, expense) => acc + expense.amount, 0);
    const grossProfit = totalRevenue - totalCogs;
    const netProfit = grossProfit - totalExpenses;

    const profitabilityDetails = Object.values(itemDetails).map(detail => ({
        ...detail,
        grossProfit: detail.totalRevenue - detail.totalCogs,
    })).sort((a,b) => b.grossProfit - a.grossProfit);
    

    return {
      totalRevenue,
      totalCogs,
      grossProfit,
      totalExpenses,
      netProfit,
      profitabilityDetails,
    };
  }, [date, activeBranch, mockOrders, mockMenuItems, mockRecipes, branchIngredients, mockExpenses]);
  
  const grossProfitMargin = reportData.totalRevenue > 0 ? (reportData.grossProfit / reportData.totalRevenue) * 100 : 0;
  const netProfitMargin = reportData.totalRevenue > 0 ? (reportData.netProfit / reportData.totalRevenue) * 100 : 0;

  return (
    <div className="space-y-8">
       <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Laporan Laba &amp; Rugi</h1>
          <p className="text-muted-foreground">
            Analisis profitabilitas untuk cabang <span className="font-semibold">{activeBranch?.name}</span>.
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

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(reportData.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">Hasil penjualan sebelum dikurangi biaya</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Laba Kotor</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(reportData.grossProfit)}</div>
            <p className="text-xs text-muted-foreground">Pendapatan dikurangi HPP</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Biaya Operasional</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(reportData.totalExpenses)}</div>
             <p className="text-xs text-muted-foreground">Total biaya di luar HPP</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Laba Bersih</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(reportData.netProfit)}</div>
            <p className="text-xs text-muted-foreground">Laba Kotor dikurangi Biaya Operasional</p>
          </CardContent>
        </Card>
      </div>

       <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Rincian Profitabilitas per Item</CardTitle>
            <CardDescription>
              Analisis laba kotor untuk setiap item menu yang terjual dalam periode ini.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Item Menu</TableHead>
                    <TableHead className="text-right">Terjual</TableHead>
                    <TableHead className="text-right">Pendapatan</TableHead>
                    <TableHead className="text-right">HPP (COGS)</TableHead>
                    <TableHead className="text-right">Laba Kotor</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {reportData.profitabilityDetails.map((item) => (
                        <TableRow key={item.menuItemId}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell className="text-right">{item.quantitySold}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.totalRevenue)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.totalCogs)}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(item.grossProfit)}</TableCell>
                        </TableRow>
                    ))}
                    {reportData.profitabilityDetails.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center h-24">
                                Tidak ada data penjualan pada periode ini.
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

    