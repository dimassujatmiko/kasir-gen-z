

"use client";

import React from "react";
import { PlusCircle, MoreHorizontal, Edit, Trash2, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { IngredientCategory, User as UserType } from "@/lib/types";
import { collection, onSnapshot, query, where, doc, deleteDoc, updateDoc, deleteField } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { AddIngredientCategoryDialog } from "../app/add-ingredient-category-dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

interface ManageIngredientCategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children?: React.ReactNode;
}

export function ManageIngredientCategoriesDialog({ open, onOpenChange, children }: ManageIngredientCategoriesDialogProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [categories, setCategories] = React.useState<IngredientCategory[]>([]);
  const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<IngredientCategory | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  const [tenantId, setTenantId] = React.useState<string | null>(null);


  React.useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, "users", user.uid);
    const unsubProfile = onSnapshot(userDocRef, (docSnap) => {
        if (!docSnap.exists()) return;
        const tenantId = (docSnap.data() as UserType).tenant_id;
        if (!tenantId) return;
        setTenantId(tenantId);
        
        const invDocRef = doc(db, "inventories", tenantId);
        const unsubscribe = onSnapshot(invDocRef, (snapshot) => {
            const data = snapshot.data();
            const cats = data?.categories ? Object.values(data.categories) : [];
            setCategories(cats as IngredientCategory[]);
        });

        return () => unsubscribe();
    });
    return () => unsubProfile();
  }, [user, db]);

  const handleAddSuccess = (newCategory: IngredientCategory) => {
    // The onSnapshot listener will automatically update the state,
    // but you could add optimistic updates here if needed.
    // setCategories(prev => [...prev, newCategory]);
  };

  const handleDelete = async () => {
    if (!deleteTarget || !tenantId) return;

    try {
        const invDocRef = doc(db, "inventories", tenantId);
        await updateDoc(invDocRef, {
            [`categories.${deleteTarget.id}`]: deleteField()
        });
        toast({
            title: "Kategori Dihapus",
            description: `Kategori "${deleteTarget.name}" telah berhasil dihapus.`,
        });
    } catch (error) {
      console.error("Error deleting ingredient category: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: "Terjadi kesalahan saat menghapus kategori.",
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
      description={`Tindakan ini akan menghapus kategori "${deleteTarget?.name}" secara permanen. Bahan baku dalam kategori ini tidak akan dihapus tetapi perlu dikategorikan ulang.`}
    />
    <AddIngredientCategoryDialog 
        open={isAddDialogOpen} 
        onOpenChange={setAddDialogOpen}
        onSuccess={handleAddSuccess}
    />
    <Dialog open={open} onOpenChange={onOpenChange}>
        {children ? (
            <DialogTrigger asChild>{children}</DialogTrigger>
        ) : (
            <DialogTrigger asChild>
                <Button variant="outline">
                    <Tags className="mr-2 h-4 w-4" />
                    Kelola Kategori
                </Button>
            </DialogTrigger>
        )}
        <DialogContent className="sm:max-w-lg">
            <DialogHeader>
                <DialogTitle>Kelola Kategori Bahan Baku</DialogTitle>
                <DialogDescription>
                    Buat dan kelola kategori untuk bahan baku Anda.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="flex justify-end">
                    <Button size="sm" onClick={() => setAddDialogOpen(true)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Tambah Kategori
                    </Button>
                </div>
                <div className="rounded-md border max-h-64 overflow-y-auto">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Nama Kategori</TableHead>
                            <TableHead>
                            <span className="sr-only">Aksi</span>
                            </TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {categories.map((category) => (
                            <TableRow key={category.id}>
                            <TableCell className="font-medium">{category.name}</TableCell>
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
                                          setDeleteTarget(category);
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
                         {categories.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={2} className="text-center h-24">
                                    Tidak ada kategori yang ditemukan.
                                </TableCell>
                            </TableRow>
                         )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </DialogContent>
    </Dialog>
    </>
  );
}
