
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
import type { Order, Table, OrderStatus, MenuItem } from "@/lib/types";
import { Separator } from "./ui/separator";
import { formatDistanceToNow } from "date-fns";
import { formatCurrency } from "@/lib/utils";

interface TableOrdersDialogProps {
  table: Table | null;
  orders: Order[];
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

function OrderCard({ order, menuItems }: { order: Order, menuItems: MenuItem[] }) {
  const [timeAgo, setTimeAgo] = React.useState(() =>
    formatDistanceToNow(order.createdAt, { addSuffix: true })
  );

  React.useEffect(() => {
    const interval = setInterval(() => {
      setTimeAgo(formatDistanceToNow(order.createdAt, { addSuffix: true }));
    }, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, [order.createdAt]);
  
  const getMenuItem = (itemId: string): MenuItem | undefined => {
    return menuItems.find((item) => item.id === itemId);
  };

  return (
    <>
      <div className="mb-3">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold">Order for {order.customerName}</h3>
          <Badge variant={statusVariant[order.status]} className="capitalize">
            {order.status}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          ID: {order.id.split("-")[0]} &bull; {timeAgo}
        </p>
      </div>

      <ShadcnTable>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead className="text-center">Qty</TableHead>
            <TableHead className="text-right">Price</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {order.items.map((item) => {
            const menuItem = getMenuItem(item.menuItemId);
            return (
              <TableRow key={item.id}>
                <TableCell className="font-medium">
                  {menuItem?.name || "Unknown Item"}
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
      <div className="flex justify-end font-bold text-lg mt-2 pr-4">
        Total: {formatCurrency(order.total)}
      </div>
    </>
  );
}


export function TableOrdersDialog({
  table,
  orders,
  open,
  onOpenChange,
}: TableOrdersDialogProps) {
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  if (!table) return null;
  
  const sortedOrders = [...orders].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Active Orders for {table.name}</DialogTitle>
          <DialogDescription>
            The following orders are currently active for this table.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4 max-h-[60vh] overflow-y-auto">
          {sortedOrders.length > 0 ? sortedOrders.map((order, index) => (
            <div key={order.id}>
              <OrderCard order={order} menuItems={menuItems} />
              {index < orders.length - 1 && <Separator className="mt-4" />}
            </div>
          )) : (
            <p className="text-center text-muted-foreground py-8">No active orders for this table.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

    