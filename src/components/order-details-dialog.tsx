
"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table as ShadcnTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus, MenuItem, Table } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Separator } from "./ui/separator";

interface OrderDetailsDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusVariant: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  "in-progress": "outline",
  completed: "default",
  cancelled: "destructive",
};

export function OrderDetailsDialog({
  order,
  open,
  onOpenChange,
}: OrderDetailsDialogProps) {
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [tables, setTables] = React.useState<Table[]>([]);
  
  if (!order) return null;

  const getMenuItem = (itemId: string): MenuItem | undefined => {
    return menuItems.find((item) => item.id === itemId);
  };
  
  const getTableName = (tableId: string | undefined) => {
    if (!tableId) return "Bawa Pulang";
    return tables.find((t) => t.id === tableId)?.name || "Meja Tidak Dikenal";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Detail Pesanan</DialogTitle>
          <DialogDescription>
            ID: {order.id.split("-")[0]} &bull; {order.createdAt.toLocaleString()}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                    <p className="text-muted-foreground">Pelanggan</p>
                    <p className="font-semibold">{order.customerName}</p>
                </div>
                 <div>
                    <p className="text-muted-foreground">Meja</p>
                    <p className="font-semibold">{getTableName(order.tableId)}</p>
                </div>
                 <div>
                    <p className="text-muted-foreground">Status</p>
                    <Badge variant={statusVariant[order.status]} className="capitalize font-semibold">{order.status}</Badge>
                </div>
            </div>

            <ShadcnTable>
                <TableHeader>
                <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-center">Jml</TableHead>
                    <TableHead className="text-right">Total Harga</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {order.items.map((item) => {
                    const menuItem = getMenuItem(item.menuItemId);
                    return (
                    <TableRow key={item.id}>
                        <TableCell>
                            <p className="font-medium">{menuItem?.name || "Item Tidak Dikenal"}</p>
                            <p className="text-xs text-muted-foreground">{formatCurrency(item.price)}</p>
                        </TableCell>
                        <TableCell className="text-center">{item.quantity}</TableCell>
                        <TableCell className="text-right">
                        {formatCurrency(item.price * item.quantity)}
                        </TableCell>
                    </TableRow>
                    );
                })}
                </TableBody>
            </ShadcnTable>
            
            <Separator />

            <div className="space-y-1 text-sm pr-4">
                <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(order.subtotal)}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Pajak ({order.tax > 0 ? order.tax / order.subtotal * 100 : 11}%)</span>
                    <span>{formatCurrency(order.tax)}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Servis ({order.serviceCharge > 0 ? order.serviceCharge / order.subtotal * 100 : 5}%)</span>
                    <span>{formatCurrency(order.serviceCharge)}</span>
                </div>
            </div>

            <div className="flex justify-end items-center font-bold text-lg mt-2 pr-4 border-t pt-4">
                <span>Total</span>
                <span className="ml-auto">{formatCurrency(order.total)}</span>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

    