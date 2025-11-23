
"use client";

import * as React from "react";
import { addDays, format, isWithinInterval } from "date-fns";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarIcon, Percent, Receipt } from "lucide-react";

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
import type { Order } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { useFirestore } from "@/firebase";

export default function TaxServicePage() {
  const { activeBranch } = useBranch();
  const db = useFirestore();
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });

  const [orders, setOrders] = React.useState<Order[]>([]);

  React.useEffect(() => {
    if (!activeBranch?.id || !date?.from || !date?.to) {
        setOrders([]);
        return;
    }
    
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


  const reportData = React.useMemo(() => {
    const completedOrders = orders.filter((order) => order.status === "completed");

    const totalTax = completedOrders.reduce((acc, order) => acc + order.tax, 0);
    const totalServiceCharge = completedOrders.reduce(
      (acc, order) => acc + order.serviceCharge,
      0
    );
    const totalRevenue = completedOrders.reduce((acc, order) => acc + order.subtotal, 0);

    return {
      totalTax,
      totalServiceCharge,
      totalRevenue,
      filteredOrders: completedOrders as Order[],
    };
  }, [orders]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Laporan Pajak & Servis
          </h1>
          <p className="text-muted-foreground">
            Rekapitulasi pajak dan biaya servis yang terkumpul dari pesanan di <span className="font-semibold">{activeBranch?.name}</span>.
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
            <CardTitle className="text-sm font-medium">Total Pendapatan (Subtotal)</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(reportData.totalRevenue)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total penjualan sebelum pajak dan servis.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pajak Terkumpul (11%)</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(reportData.totalTax)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total PPN yang perlu disetorkan.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Servis Terkumpul (5%)</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(reportData.totalServiceCharge)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total biaya servis dari pelanggan.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rincian Pajak & Servis per Pesanan</CardTitle>
          <CardDescription>
            Daftar semua pesanan yang telah selesai dalam periode yang dipilih.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>No. Pesanan</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">Pajak</TableHead>
                <TableHead className="text-right">Servis</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.filteredOrders.map((order, index) => {
                const orderNumber = reportData.filteredOrders.length - index;
                return (
                <TableRow key={order.id}>
                  <TableCell>{format(order.createdAt, "PP")}</TableCell>
                  <TableCell className="font-medium">#{orderNumber}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell className="text-right">{formatCurrency(order.subtotal)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(order.tax)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(order.serviceCharge)}</TableCell>
                  <TableCell className="text-right font-semibold">{formatCurrency(order.total)}</TableCell>
                </TableRow>
                )
              })}
              {reportData.filteredOrders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24">
                    Tidak ada pesanan yang selesai pada periode ini.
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
