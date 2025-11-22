
"use client";

import React from "react";
import { collection, query, where, getDocs, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MoreHorizontal, Edit, Trash2, QrCode } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { QrCodeDialog } from "@/components/qr-code-dialog";
import type { Table as TableType } from "@/lib/types";
import { AddTableDialog } from "@/components/add-table-dialog";
import { useBranch } from "@/contexts/branch-context";

export default function TablesPage() {
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const router = useRouter();
  const [selectedTable, setSelectedTable] = React.useState<TableType | null>(null);
  const [isAddTableDialogOpen, setAddTableDialogOpen] = React.useState(false);
  const [tables, setTables] = React.useState<TableType[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    if (user && user.role !== 'owner' && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);

  React.useEffect(() => {
    if (!activeBranch) return;

    setIsLoading(true);
    const q = query(collection(db, "tables"), where("branch_id", "==", activeBranch.id));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const tablesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TableType));
      setTables(tablesData);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching tables:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [activeBranch]);


  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return <div className="flex h-full items-center justify-center"><p>Access Denied</p></div>;
  }
  
  const handleAddSuccess = (newTable: TableType) => {
    // onSnapshot will handle this automatically, but we can optimistically add it
    // setTables(prev => [...prev, newTable]);
  };

  return (
    <>
      <QrCodeDialog 
        table={selectedTable}
        open={!!selectedTable}
        onOpenChange={(open) => !open && setSelectedTable(null)}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Manage Tables
            </h1>
            <p className="text-muted-foreground">
              Manage your coffee shop's tables for {activeBranch?.name}.
            </p>
          </div>
          <AddTableDialog 
            open={isAddTableDialogOpen} 
            onOpenChange={setAddTableDialogOpen}
            onSuccess={handleAddSuccess}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Tables</CardTitle>
            <CardDescription>
              A list of all tables in your branch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Table Name</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>QR Code</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      Loading tables...
                    </TableCell>
                  </TableRow>
                ) : tables.map((table) => (
                  <TableRow key={table.id}>
                    <TableCell className="font-medium">{table.name}</TableCell>
                    <TableCell>{table.capacity} people</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => setSelectedTable(table)}>
                        <QrCode className="mr-2 h-4 w-4" />
                        Show QR
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Edit</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                 {!isLoading && tables.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            No tables found for this branch. Click "Add Table" to get started.
                        </TableCell>
                    </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
