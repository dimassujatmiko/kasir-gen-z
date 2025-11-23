
"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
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
import type { OrderStatus, Order, Table as TableType } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { TableOrdersDialog } from "@/components/table-orders-dialog";
import { ReceiptDialog } from "@/components/receipt-dialog";
import { useBranch } from "@/hooks/use-branch";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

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
  const { activeBranch } = useBranch();
  const [selectedTable, setSelectedTable] = React.useState<TableType | null>(null);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [selectedOrderNumber, setSelectedOrderNumber] = React.useState<number | null>(null);
  
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [tables, setTables] = React.useState<TableType[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState("");
  const db = useFirestore();

  React.useEffect(() => {
    if (!activeBranch) {
        setIsLoading(false);
        return;
    }

    setIsLoading(true);

    const tablesQuery = query(collection(db, "tables"), where("branch_id", "==", activeBranch.id));
    const ordersQuery = query(collection(db, "orders"), where("branch_id", "==", activeBranch.id), orderBy("createdAt", "desc"));
    
    const unsubTables = onSnapshot(tablesQuery, (querySnapshot) => {
      const tablesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TableType));
      setTables(tablesData);
    }, (error) => {
      console.error("Error fetching tables:", error);
    });
    
    const unsubOrders = onSnapshot(ordersQuery, (querySnapshot) => {
        const ordersData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt.toDate(),
            } as Order
        });
        setOrders(ordersData);
        setIsLoading(false);
    }, (error) => {
      console.error("Error fetching orders:", error);
      setIsLoading(false);
    });

    return () => {
        unsubTables();
        unsubOrders();
    };
  }, [activeBranch, db]);

  const filteredOrders = React.useMemo(() => {
    if (!searchTerm) {
      return orders;
    }
    return orders.filter(
      (order) =>
        order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [orders, searchTerm]);


  const getTableName = (tableId: string | undefined) => {
    if (!tableId) return "Bawa Pulang";
    return tables.find((t) => t.id === tableId)?.name || "Meja Tidak Dikenal";
  };
  
  const getTableOrders = (tableId: string) => {
    return orders.filter(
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
  
  const handleOrderRowClick = (order: Order, orderNumber: number) => {
    setSelectedOrder(order);
    setSelectedOrderNumber(orderNumber);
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
      <ReceiptDialog
        order={selectedOrder}
        orderNumber={selectedOrderNumber ?? undefined}
        activeBranch={activeBranch}
        open={!!selectedOrder}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrder(null);
            setSelectedOrderNumber(null);
          }
        }}
      />
      <div className="space-y-8">
        
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Status Meja</CardTitle>
                <CardDescription>
                Status terkini semua meja untuk {activeBranch?.name}.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-4">
                {tables.map((table) => {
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
                        <p className="text-sm capitalize">{status === 'empty' ? `${table.capacity} kursi` : status.replace('-', ' ')}</p>
                    </div>
                    );
                })}
                </div>
                 {tables.length === 0 && (
                    <div className="text-center py-10">
                        <p className="text-muted-foreground">Tidak ada meja untuk cabang ini.</p>
                    </div>
                )}
            </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="font-headline text-2xl">
                  Pesanan Terkini
                </CardTitle>
                <CardDescription>
                  Daftar pesanan terbaru di {activeBranch?.name}.
                </CardDescription>
              </div>
              <div className="relative sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Cari nama atau ID pesanan..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No.</TableHead>
                    <TableHead>Pelanggan</TableHead>
                    <TableHead>Meja</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Tanggal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                     <TableRow>
                        <TableCell colSpan={6} className="text-center h-24">
                           Memuat data pesanan...
                        </TableCell>
                    </TableRow>
                  ) : filteredOrders.map((order, index) => {
                    const orderNumber = orders.length - index;
                    return (
                        <TableRow key={order.id} onClick={() => handleOrderRowClick(order, orderNumber)} className="cursor-pointer">
                        <TableCell className="font-medium">
                            #{orderNumber}
                        </TableCell>
                        <TableCell>{order.customerName}</TableCell>
                        <TableCell>{getTableName(order.tableId)}</TableCell>
                        <TableCell>
                            <Badge
                            variant={statusVariant[order.status]}
                            className="capitalize"
                            >
                            {order.status.replace('-',' ')}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            {formatCurrency(order.total)}
                        </TableCell>
                        <TableCell className="text-right">
                            {order.createdAt.toLocaleDateString()}
                        </TableCell>
                        </TableRow>
                    );
                  })}
                  {!isLoading && filteredOrders.length === 0 && (
                      <TableRow>
                          <TableCell colSpan={6} className="text-center h-24">
                              {searchTerm ? "Pesanan tidak ditemukan." : "Tidak ada pesanan untuk cabang ini."}
                          </TableCell>
                      </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            
            {/* Mobile Card List */}
            <div className="md:hidden space-y-4">
              {isLoading ? (
                  <p className="text-center text-muted-foreground py-10">Memuat data pesanan...</p>
              ) : filteredOrders.map((order, index) => {
                 const orderNumber = orders.length - index;
                 return (
                    <Card key={order.id} onClick={() => handleOrderRowClick(order, orderNumber)} className="cursor-pointer">
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <CardTitle className="text-lg">{order.customerName}</CardTitle>
                            <Badge
                            variant={statusVariant[order.status]}
                            className="capitalize"
                            >
                            {order.status.replace('-',' ')}
                            </Badge>
                        </div>
                        <CardDescription>{getTableName(order.tableId)} &bull; {order.createdAt.toLocaleDateString()}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-between items-center">
                        <p className="text-sm text-muted-foreground">No. #{orderNumber}</p>
                        <p className="font-semibold text-lg">{formatCurrency(order.total)}</p>
                    </CardContent>
                    </Card>
                 );
              })}
               {!isLoading && filteredOrders.length === 0 && (
                  <div className="text-center py-10">
                      <p className="text-muted-foreground">{searchTerm ? "Pesanan tidak ditemukan." : "Tidak ada pesanan untuk cabang ini."}</p>
                  </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

    