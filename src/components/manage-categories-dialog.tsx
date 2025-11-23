
"use client";

import React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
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
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MenuCategory } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { addDoc, collection, serverTimestamp, doc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ConfirmationDialog } from "./ui/confirmation-dialog";

const addCategorySchema = z.object({
  name: z.string().min(2, { message: "Nama kategori minimal 2 karakter." }),
});

type AddCategoryFormValues = z.infer<typeof addCategorySchema>;

interface ManageCategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    categories: MenuCategory[];
}

export function ManageCategoriesDialog({ open, onOpenChange, categories }: ManageCategoriesDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<MenuCategory | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  
  const form = useForm<AddCategoryFormValues>({
    resolver: zodResolver(addCategorySchema),
    defaultValues: { name: "" },
  });

  const onSubmit = async (data: AddCategoryFormValues) => {
    if (!user?.tenant_id) { // <-- GUARD CLAUSE
      toast({ variant: "destructive", title: "Error", description: "Pengguna tidak terautentikasi atau ID tenant tidak ada."});
      return;
    }
    setIsSubmitting(true);

    try {
      await addDoc(collection(db, "menuCategories"), {
        tenant_id: user.tenant_id,
        name: data.name,
        createdAt: serverTimestamp(),
      });

      toast({
        title: "Kategori Ditambahkan",
        description: `Kategori "${data.name}" telah berhasil ditambahkan.`,
      });
      form.reset();
    } catch (error) {
      console.error("Error adding category: ", error);
      toast({ variant: "destructive", title: "Error", description: "Tidak dapat menambahkan kategori." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteDoc(doc(db, "menuCategories", deleteTarget.id));
      toast({
        title: "Kategori Dihapus",
        description: `Kategori "${deleteTarget.name}" telah berhasil dihapus.`,
      });
    } catch (error) {
      console.error("Error deleting category: ", error);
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
        description={`Tindakan ini akan menghapus kategori "${deleteTarget?.name}" secara permanen. Item menu dalam kategori ini tidak akan dihapus tetapi perlu dikategorikan ulang.`}
      />
      <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogTrigger asChild>
              <Button variant="outline">
                  <Tags className="mr-2 h-4 w-4" />
                  Kelola Kategori
              </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                  <DialogTitle>Kelola Kategori Menu</DialogTitle>
                  <DialogDescription>
                      Buat dan kelola kategori untuk item menu Anda.
                  </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem className="flex-grow">
                            <FormControl>
                              <Input placeholder="Nama kategori baru..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" size="sm" disabled={isSubmitting}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          {isSubmitting ? "Menambahkan..." : "Tambah"}
                      </Button>
                    </form>
                  </Form>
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
