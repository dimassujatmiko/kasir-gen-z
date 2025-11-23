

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
import { ExpenseCategory } from "@/lib/types";
import { AddExpenseCategoryDialog } from "../app/add-expense-category-dialog";
import { ConfirmationDialog } from "./ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

interface ManageExpenseCategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children?: React.ReactNode;
}

export function ManageExpenseCategoriesDialog({ open, onOpenChange, children }: ManageExpenseCategoriesDialogProps) {
    const [categories, setCategories] = React.useState<ExpenseCategory[]>([]);
    const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);
    const [deleteTarget, setDeleteTarget] = React.useState<ExpenseCategory | null>(null);
    const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
    const { toast } = useToast();

    const handleAddCategory = (newCategory: ExpenseCategory) => {
        setCategories(prev => [...prev, newCategory]);
    }

    const handleDelete = async () => {
      if (!deleteTarget) return;
      // In a real app, this would be a Firestore delete operation
      console.log("Menghapus kategori pengeluaran:", deleteTarget.id);
      setCategories(prev => prev.filter(c => c.id !== deleteTarget.id));
      toast({
        title: "Kategori Dihapus",
        description: `Kategori "${deleteTarget.name}" telah berhasil dihapus.`,
      });
      setDeleteTarget(null);
    };

  return (
    <>
      <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus kategori pengeluaran "${deleteTarget?.name}" secara permanen.`}
      />
      <AddExpenseCategoryDialog 
          open={isAddDialogOpen} 
          onOpenChange={setAddDialogOpen} 
          onSuccess={handleAddCategory}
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
                  <DialogTitle>Kelola Kategori Pengeluaran</DialogTitle>
                  <DialogDescription>
                      Buat dan kelola kategori untuk pengeluaran operasional Anda.
                  </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                  <div className="flex justify-end">
                      <Button size="sm" onClick={() => setAddDialogOpen(true)}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Tambah Kategori
                      </Button>
                  </div>
                  <div className="rounded-md border">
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
