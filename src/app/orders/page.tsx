"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { mockOrders, mockTables } from "@/lib/mock-data";
import type { OrderStatus, Order, Table as TableType } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { TableOrdersDialog } from "@/components/table-orders-dialog";
import { OrderDetailsDialog } from "@/components/order-details-dialog";

const statusVariant: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  "in-progress": "outline",
  completed: "default",
  cancelled: "destructive",
};

const statusColor: Record<OrderStatus | "empty", string> = {
  pending: "bg-accent text-accent-foreground hover:bg-accent/80 cursor-pointer",
  "in-progress":
    "bg-primary text-primary-foreground hover:bg-primary/80 cursor-pointer",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
  empty: "bg-muted text-muted-foreground",
};

export default function OrdersPage() {
  const [selectedTable, setSelectedTable] = React.useState<TableType | null>(null);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);

  const getTableName = (tableId: string | undefined) => {
    if (!tableId) return "Takeaway";
    return mockTables.find((t) => t.id === tableId)?.name || "Unknown Table";
  };
  
  const getTableOrders = (tableId: string) => {
    return mockOrders.filter(
      (order) => order.tableId === tableId && (order.status === "in-progress" || order.status === "pending")
    );
  }

  const getTableStatus = (tableOrders: Order[]) => {
    if (tableOrders.length === 0) return "empty";
    if (tableOrders.some(order => order.status === 'in-progress')) return "in-progress";
    return "pending";
  }

  const handleTableClick = (table: TableType, status: OrderStatus | 'empty') => {
    if (status !== 'empty') {
      setSelectedTable(table);
    }
  }
  
  const handleOrderRowClick = (order: Order) => {
    setSelectedOrder(order);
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
      <OrderDetailsDialog
        order={selectedOrder}
        open={!!selectedOrder}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrder(null);
          }
        }}
      />
      <div className="space-y-8">
        
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Table Status</CardTitle>
                <CardDescription>
                Current status of all tables. Click an active table to see details.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4">
                {mockTables.map((table) => {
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
            </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">
              Recent Orders
            </CardTitle>
            <CardDescription>
              A list of the most recent orders in your branch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Table</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockOrders.map((order) => (
                  <TableRow key={order.id} onClick={() => handleOrderRowClick(order)} className="cursor-pointer">
                    <TableCell className="font-medium">
                      {order.id.split("-")[0]}
                    </TableCell>
                    <TableCell>{order.customerName}</TableCell>
                    <TableCell>{getTableName(order.tableId)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={statusVariant[order.status]}
                        className="capitalize"
                      >
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell className="text-right">
                      {order.createdAt.toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
