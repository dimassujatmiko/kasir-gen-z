
"use client";

import React from "react";
import { collection, query, where, onSnapshot, doc, deleteDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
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
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

export default function TablesPage() {
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const [selectedTableForQr, setSelectedTableForQr] = React.useState<TableType | null>(null);
  const [isAddTableDialogOpen, setAddTableDialogOpen] = React.useState(false);
  const [tables, setTables] = React.useState<TableType[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<TableType | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);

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
  }, [activeBranch, db]);


  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return <div className="flex h-full items-center justify-center"><p>Akses Ditolak</p></div>;
  }
  
  const handleAddSuccess = (newTable: TableType) => {
    // onSnapshot will handle this automatically, but we can optimistically add it
    // setTables(prev => [...prev, newTable]);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteDoc(doc(db, "tables", deleteTarget.id));
      toast({
        title: "Meja Dihapus",
        description: `Meja "${deleteTarget.name}" telah berhasil dihapus.`,
      });
    } catch (error) {
      console.error("Error deleting table: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: "Terjadi kesalahan saat menghapus meja.",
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
        description={`Tindakan ini akan menghapus meja "${deleteTarget?.name}" secara permanen. Ini tidak dapat dibatalkan.`}
      />
      <QrCodeDialog 
        table={selectedTableForQr}
        open={!!selectedTableForQr}
        onOpenChange={(open) => !open && setSelectedTableForQr(null)}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Kelola Meja
            </h1>
            <p className="text-muted-foreground">
              Kelola meja coffee shop Anda untuk {activeBranch?.name}.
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
            <CardTitle>Meja Anda</CardTitle>
            <CardDescription>
              Daftar semua meja di cabang Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Meja</TableHead>
                  <TableHead>Kapasitas</TableHead>
                  <TableHead>Kode QR</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      Memuat data meja...
                    </TableCell>
                  </TableRow>
                ) : tables.map((table) => (
                  <TableRow key={table.id}>
                    <TableCell className="font-medium">{table.name}</TableCell>
                    <TableCell>{table.capacity} orang</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => setSelectedTableForQr(table)}>
                        <QrCode className="mr-2 h-4 w-4" />
                        Tampilkan QR
                      </Button>
                    </TableCell>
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
                              setDeleteTarget(table);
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
                ))}
                 {!isLoading && tables.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            Tidak ada meja untuk cabang ini. Klik "Tambah Meja" untuk memulai.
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
