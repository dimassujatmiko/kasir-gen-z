

"use client";

import * as React from "react";
import { addDays, format, isWithinInterval } from "date-fns";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarIcon } from "lucide-react";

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
import type { MenuItem, Recipe, Ingredient, Order, UserData } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { useBranch } from "@/hooks/use-branch";
import { collection, onSnapshot, query, where, getDoc, doc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";

interface CogsDetail {
    menuItem: MenuItem;
    unitCogs: number;
    unitProfit: number;
    quantitySold: number;
    totalCogs: number;
    totalRevenue: number;
}


export default function CogsPage() {
    const { user } = useUser();
    const db = useFirestore();
    const { activeBranch } = useBranch();
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: addDays(new Date(), -30),
        to: new Date(),
    });
    
    const [orders, setOrders] = React.useState<Order[]>([]);
    const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
    const [recipes, setRecipes] = React.useState<Recipe[]>([]);
    const [ingredients, setIngredients] = React.useState<Ingredient[]>([]);

    React.useEffect(() => {
        if (!user) return;
        const fetchTenantData = async () => {
            const userDocRef = doc(db, "users", user.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (!userDocSnap.exists()) return;
            const tenantId = (userDocSnap.data() as UserData).tenant_id;
            if (!tenantId) return;

            const unsubs: (() => void)[] = [];
            const collectionsToFetch = [
                { name: "menuItems", setter: setMenuItems },
                { name: "recipes", setter: setRecipes },
            ];

            collectionsToFetch.forEach(({ name, setter }) => {
                const q = query(collection(db, name), where("tenant_id", "==", tenantId));
                const unsub = onSnapshot(q, (snapshot) => {
                    setter(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
                });
                unsubs.push(unsub);
            });
            return unsubs;
        }

        fetchTenantData().then(unsubs => {
            return () => unsubs?.forEach(unsub => unsub());
        })
    }, [user, db]);
    
    React.useEffect(() => {
        if (!activeBranch?.id || !date?.from || !date?.to) return;
        
        const unsubs: (() => void)[] = [];
        
        const ordersQuery = query(
            collection(db, "orders"),
            where("branch_id", "==", activeBranch.id),
            where("createdAt", ">=", date.from),
            where("createdAt", "<=", date.to)
        );
        const unsubOrders = onSnapshot(ordersQuery, (snapshot) => {
            const fetchedOrders = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id, ...data, createdAt: data.createdAt.toDate()
                } as Order;
            });
            setOrders(fetchedOrders);
        });
        unsubs.push(unsubOrders);

        const ingredientsQuery = query(collection(db, "ingredients"), where("branch_id", "==", activeBranch.id));
        const unsubIngredients = onSnapshot(ingredientsQuery, (snapshot) => {
            setIngredients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ingredient)));
        });
        unsubs.push(unsubIngredients);


        return () => unsubs.forEach(unsub => unsub());
    }, [activeBranch?.id, date, db]);


    const getRecipe = (id: string): Recipe | undefined => recipes.find(r => r.id === id);
    const getIngredient = (id: string): Ingredient | undefined => ingredients.find(i => i.id === id);

    const calculateUnitCogs = (menuItem: MenuItem): number => {
        if (!menuItem.recipeId) return 0;
        const recipe = getRecipe(menuItem.recipeId);
        if (!recipe) return 0;
        
        return recipe.ingredients.reduce((total, recipeIngredient) => {
            const ingredient = getIngredient(recipeIngredient.ingredientId);
            if (ingredient && ingredient.cost_per_unit) {
                return total + (recipeIngredient.quantity * ingredient.cost_per_unit);
            }
            return total;
        }, 0);
    }

    const cogsReportData = React.useMemo((): CogsDetail[] => {
        if (!activeBranch || !date?.from || !date?.to) return [];
        
        const completedOrders = orders.filter(order => order.status === "completed");
          
        const salesByItem: { [key: string]: { quantity: number; revenue: number } } = {};

        completedOrders.forEach((order) => {
            order.items.forEach((item) => {
                if (!salesByItem[item.menuItemId]) {
                    salesByItem[item.menuItemId] = { quantity: 0, revenue: 0 };
                }
                salesByItem[item.menuItemId].quantity += item.quantity;
                salesByItem[item.menuItemId].revenue += item.price * item.quantity;
            });
        });

        return menuItems.map(menuItem => {
            const unitCogs = calculateUnitCogs(menuItem);
            const sales = salesByItem[menuItem.id] || { quantity: 0, revenue: 0 };

            return {
                menuItem: menuItem,
                unitCogs: unitCogs,
                unitProfit: menuItem.price - unitCogs,
                quantitySold: sales.quantity,
                totalCogs: sales.quantity * unitCogs,
                totalRevenue: sales.revenue,
            };
        }).sort((a, b) => b.totalCogs - a.totalCogs);

    }, [date, activeBranch, ingredients, menuItems, orders, recipes]);

    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Laporan HPP (COGS)</h1>
            <p className="text-muted-foreground">
              Rincian biaya pokok penjualan untuk item menu di cabang <span className="font-semibold">{activeBranch?.name}</span>.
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
                        <span>Pick a date</span>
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
  
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Analisis HPP per Item</CardTitle>
            <CardDescription>
                Rincian biaya, profit, dan penjualan untuk setiap item menu dalam periode yang dipilih.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Item Menu</TableHead>
                        <TableHead className="text-right">Harga Jual</TableHead>
                        <TableHead className="text-right">HPP / Unit</TableHead>
                        <TableHead className="text-right">Margin Laba / Unit</TableHead>
                        <TableHead className="text-right">Terjual</TableHead>
                        <TableHead className="text-right">Total HPP</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {cogsReportData.map((item) => (
                        <TableRow key={item.menuItem.id}>
                            <TableCell className="font-medium">{item.menuItem.name}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.menuItem.price)}</TableCell>
                            <TableCell className="text-right">
                                {item.unitCogs > 0 ? formatCurrency(item.unitCogs) : <Badge variant="outline">No Recipe</Badge>}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                                {item.unitCogs > 0 ? formatCurrency(item.unitProfit) : '-'}</TableCell>
                            <TableCell className="text-right">{item.quantitySold}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(item.totalCogs)}</TableCell>
                        </TableRow>
                    ))}
                     {cogsReportData.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center h-24">
                                Tidak ada data untuk ditampilkan.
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
