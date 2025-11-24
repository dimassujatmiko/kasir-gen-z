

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
  DialogFooter,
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
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MenuCategory, User as UserType } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { addDoc, collection, serverTimestamp, doc, deleteDoc, updateDoc, onSnapshot, query, where, getDoc, setDoc, FieldValue, deleteField } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { ConfirmationDialog } from "./ui/confirmation-dialog";

const categorySchema = z.object({
  name: z.string().min(2, { message: "Nama kategori minimal 2 karakter." }),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface ManageCategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    categories: MenuCategory[];
}

export function ManageCategoriesDialog({ open, onOpenChange, categories: initialCategories }: ManageCategoriesDialogProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [categories, setCategories] = React.useState<MenuCategory[]>(initialCategories);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<MenuCategory | null>(null);
  const [editTarget, setEditTarget] = React.useState<MenuCategory | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  const [tenantId, setTenantId] = React.useState<string | null>(null);
  
  const addForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "" },
  });

  const editForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "" },
  });

  React.useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    getDoc(userDocRef).then(docSnap => {
      if (docSnap.exists()) {
        const userData = docSnap.data() as UserType;
        setTenantId(userData.tenant_id);
      }
    });
  }, [user, db]);

  React.useEffect(() => {
    if (!tenantId) return;
    const menuDocRef = doc(db, "menus", tenantId);
    const unsubscribe = onSnapshot(menuDocRef, (snapshot) => {
        const data = snapshot.data();
        const fetchedCategories = data?.categories ? Object.values(data.categories) : [];
        setCategories(fetchedCategories as MenuCategory[]);
    });
    return () => unsubscribe();
  }, [tenantId, db]);


  React.useEffect(() => {
    if (editTarget) {
        editForm.setValue("name", editTarget.name);
    }
  }, [editTarget, editForm]);

  const onAddSubmit = async (data: CategoryFormValues) => {
    if (!tenantId) return;
    setIsSubmitting(true);

    try {
        const newCategoryId = `cat_${Date.now()}`;
        const newCategory: MenuCategory = {
            id: newCategoryId,
            name: data.name,
        };
        const menuDocRef = doc(db, 'menus', tenantId);
        await setDoc(menuDocRef, {
            categories: { [newCategoryId]: newCategory }
        }, { merge: true });

        toast({
            title: "Kategori Ditambahkan",
            description: `Kategori "${data.name}" telah berhasil ditambahkan.`,
        });
        addForm.reset();
    } catch (error) {
      console.error("Error adding category: ", error);
      toast({ variant: "destructive", title: "Error", description: "Tidak dapat menambahkan kategori." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onEditSubmit = async (data: CategoryFormValues) => {
    if (!editTarget || !tenantId) return;
    setIsSubmitting(true);
    try {
        const menuDocRef = doc(db, "menus", tenantId);
        await updateDoc(menuDocRef, {
            [`categories.${editTarget.id}.name`]: data.name
        });
        toast({
            title: "Kategori Diperbarui",
            description: `Kategori telah diubah menjadi "${data.name}".`,
        });
        setEditTarget(null);
    } catch (error) {
        console.error("Error updating category:", error);
        toast({ variant: "destructive", title: "Error", description: "Gagal memperbarui kategori." });
    } finally {
        setIsSubmitting(false);
    }
  };


  const handleDelete = async () => {
    if (!deleteTarget || !tenantId) return;
    try {
        const menuDocRef = doc(db, "menus", tenantId);
        await updateDoc(menuDocRef, {
            [`categories.${deleteTarget.id}`]: deleteField()
        });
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
      {/* Edit Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(isOpen) => !isOpen && setEditTarget(null)}>
        <DialogContent>
             <DialogHeader>
                <DialogTitle>Ubah Kategori Menu</DialogTitle>
                <DialogDescription>Ubah nama untuk kategori ini.</DialogDescription>
            </DialogHeader>
            <Form {...editForm}>
                <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 py-4">
                     <FormField
                        control={editForm.control}
                        name="name"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nama Kategori Baru</FormLabel>
                            <FormControl>
                            <Input {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setEditTarget(null)}>Batal</Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                  <DialogTitle>Kelola Kategori Menu</DialogTitle>
                  <DialogDescription>
                      Buat dan kelola kategori untuk item menu Anda.
                  </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                  <Form {...addForm}>
                    <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="flex items-start gap-2">
                      <FormField
                        control={addForm.control}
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
                                      <DropdownMenuItem onSelect={() => setEditTarget(category)}>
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
