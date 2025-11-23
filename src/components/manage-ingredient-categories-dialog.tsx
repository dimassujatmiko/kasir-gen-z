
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
import { IngredientCategory } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { AddIngredientCategoryDialog } from "./add-ingredient-category-dialog";

interface ManageIngredientCategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children?: React.ReactNode;
}

export function ManageIngredientCategoriesDialog({ open, onOpenChange, children }: ManageIngredientCategoriesDialogProps) {
  const { user } = useAuth();
  const [categories, setCategories] = React.useState<IngredientCategory[]>([]);
  const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);

  React.useEffect(() => {
    if (!user?.tenant_id) return;
    
    const q = query(collection(db, "ingredientCategories"), where("tenant_id", "==", user.tenant_id));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as IngredientCategory));
      setCategories(cats);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAddSuccess = (newCategory: IngredientCategory) => {
    // The onSnapshot listener will automatically update the state,
    // but you could add optimistic updates here if needed.
    // setCategories(prev => [...prev, newCategory]);
  };

  return (
    <>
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
                                    <DropdownMenuItem className="text-destructive focus:text-destructive" disabled>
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

    