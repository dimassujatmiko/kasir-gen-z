"use client";

import React from "react";
import Link from "next/link";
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
import type { OrderStatus } from "@/lib/types";
import { PlusCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const statusVariant: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
    pending: "secondary",
    "in-progress": "outline",
    completed: "default",
    cancelled: "destructive"
}

export default function OrdersPage() {

  const getTableName = (tableId: string | undefined) => {
    if (!tableId) return "Takeaway";
    return mockTables.find(t => t.id === tableId)?.name || "Unknown Table";
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Orders</h1>
          <p className="text-muted-foreground">
            Manage and track all customer orders.
          </p>
        </div>
        <Button asChild>
          <Link href="/orders/new">
            <PlusCircle className="mr-2 h-4 w-4" />
            New Order
          </Link>
        </Button>
      </div>

      <Card>
          <CardHeader>
          <CardTitle className="font-headline text-2xl">Recent Orders</CardTitle>
          <CardDescription>A list of the most recent orders in your branch.</CardDescription>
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
                  <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id.split('-')[0]}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>{getTableName(order.tableId)}</TableCell>
                  <TableCell>
                      <Badge variant={statusVariant[order.status]} className="capitalize">{order.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(order.total)}</TableCell>
                  <TableCell className="text-right">{order.createdAt.toLocaleDateString()}</TableCell>
                  </TableRow>
              ))}
              </TableBody>
          </Table>
          </CardContent>
      </Card>
    </div>
  );
}
