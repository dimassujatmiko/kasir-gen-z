"use client";

import React from "react";
import { PlusCircle, MoreHorizontal, Edit, Trash2 } from "lucide-react";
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
import { useRouter } from "next/navigation";
import { Supplier, UserData } from "@/lib/types";
import { collection, query, where, doc, deleteDoc, getDocs, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { AddSupplierDialog } from "@/components/add-supplier-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

export default function SuppliersPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Supplier | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  const [tenantId, setTenantId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.uid && db) {
      getDoc(doc(db, "users", user.uid)).then(docSnap => {
        if (docSnap.exists()) {
          setTenantId((docSnap.data() as UserData).tenant_id);
        } else {
            setIsLoading(false);
        }
      });
    } else if (!user) {
        setIsLoading(false);
    }
  }, [user, db]);

  React.useEffect(() => {
    if (!tenantId) {
        if (user) setIsLoading(true);
        else setIsLoading(false);
        return;
    }
    
    const fetchSuppliers = async () => {
        setIsLoading(true);
        try {
            const q = query(collection(db, "suppliers"), where("tenant_id", "==", tenantId));
            const querySnapshot = await getDocs(q);
            const suppliersData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
            setSuppliers(suppliersData);
        } catch (error) {
            console.error("Error fetching suppliers:", error);
            toast({ variant: "destructive", title: "Gagal memuat pemasok." });
        } finally {
            setIsLoading(false);
        }
    };
    
    fetchSuppliers();
  }, [tenantId, db, toast]);

  if (isAuthLoading) {
     return <Skeleton className="h-96 w-full" />;
  }
  
  const handleAddSuccess = () => {
    // Refetch suppliers after adding
    if (tenantId) {
        const fetchSuppliers = async () => {
            const q = query(collection(db, "suppliers"), where("tenant_id", "==", tenantId));
            const querySnapshot = await getDocs(q);
            const suppliersData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
            setSuppliers(suppliersData);
        };
        fetchSuppliers();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteDoc(doc(db, "suppliers", deleteTarget.id));
      setSuppliers(prev => prev.filter(s => s.id !== deleteTarget.id));
      toast({
        title: "Pemasok Dihapus",
        description: `Pemasok "${deleteTarget.name}" telah berhasil dihapus.`,
      });
    } catch (error) {
      console.error("Error deleting supplier: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: "Terjadi kesalahan saat menghapus pemasok.",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus pemasok "${deleteTarget?.name}" secara permanen. Ini tidak dapat dibatalkan.`}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Pemasok
            </h1>
            <p className="text-muted-foreground">
              Kelola pemasok bahan baku dan material Anda.
            </p>
          </div>
          <AddSupplierDialog
            open={isAddDialogOpen}
            onOpenChange={setAddDialogOpen}
            onSuccess={handleAddSuccess}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Pemasok Anda</CardTitle>
            <CardDescription>
              Daftar semua pemasok untuk bisnis Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Pemasok</TableHead>
                  <TableHead>Narahubung</TableHead>
                  <TableHead>Nomor Telepon</TableHead>
                  <TableHead>Alamat</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                          Memuat data pemasok...
                      </TableCell>
                  </TableRow>
                ) : suppliers.length > 0 ? (
                  suppliers.map((supplier) => (
                      <TableRow key={supplier.id}>
                      <TableCell className="font-medium">{supplier.name}</TableCell>
                      <TableCell>{supplier.contactPerson}</TableCell>
                      <TableCell>{supplier.phone}</TableCell>
                      <TableCell>{supplier.address || '-'}</TableCell>
                      <TableCell className="text-right">
                          <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                              <Button aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Buka menu</span>
                              </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                              <DropdownMenuItem disabled>
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Ubah</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-destructive focus:text-destructive"
                                onSelect={() => {
                                  setDeleteTarget(supplier);
                                  setConfirmDeleteDialogOpen(true);
                                }}
                              >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  <span>Hapus</span>
                              </DropdownMenuItem>
                          </DropdownMenuContent>
                          </DropdownMenu>
                      </TableCell>
                      </TableRow>
                  ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">
                            Tidak ada pemasok yang ditemukan.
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
