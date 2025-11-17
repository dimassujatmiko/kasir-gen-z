"use client";

import React from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { mockOrders, mockTables, mockMenuItems } from "@/lib/mock-data";
import type { OrderStatus } from "@/lib/types";
import { NewOrderDialog } from "@/components/new-order-dialog";
import { PlusCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


const statusVariant: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
    pending: "secondary",
    "in-progress": "outline",
    completed: "default",
    cancelled: "destructive"
}


export default function OrdersPage() {
  const [isNewOrderDialogOpen, setNewOrderDialogOpen] = React.useState(false);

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
        <NewOrderDialog open={isNewOrderDialogOpen} onOpenChange={setNewOrderDialogOpen} />
      </div>

      <Tabs defaultValue="orders">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="menu">Menu</TabsTrigger>
        </TabsList>
        <TabsContent value="orders">
            <Card className="mt-4">
                <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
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
                        <TableCell className="text-right">${order.total.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{order.createdAt.toLocaleDateString()}</TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="menu">
            <div className="space-y-4 mt-4">
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {mockMenuItems.map((item) => (
                    <Card key={item.id} className="flex flex-col cursor-pointer hover:bg-accent transition-colors">
                    <CardHeader className="p-0">
                        <div className="relative h-48 w-full">
                        <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover rounded-t-lg"
                            data-ai-hint={item.imageHint}
                        />
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 flex-1">
                        <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{item.name}</CardTitle>
                        <Badge variant="secondary">{item.category}</Badge>
                        </div>
                        <CardDescription className="mt-2">{item.description}</CardDescription>
                    </CardContent>
                    <CardFooter className="p-4 flex justify-between items-center">
                        <p className="text-lg font-semibold">${item.price.toFixed(2)}</p>
                        <Button variant="outline" size="sm">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add
                        </Button>
                    </CardFooter>
                    </Card>
                ))}
                </div>
            </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}