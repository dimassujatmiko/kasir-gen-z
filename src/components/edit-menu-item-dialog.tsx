
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { useFirestore } from "@/firebase";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { MenuCategory, MenuItem, Recipe } from "@/lib/types";

const editMenuItemSchema = z.object({
  name: z.string().min(1, { message: "Nama item wajib diisi." }),
  description: z.string().min(1, { message: "Deskripsi wajib diisi." }),
  price: z.coerce.number().min(0, { message: "Harga harus angka positif." }),
  category: z.string({
    required_error: "Silakan pilih kategori.",
  }),
  recipeId: z.string().optional(),
});

type EditMenuItemFormValues = z.infer<typeof editMenuItemSchema>;

interface EditMenuItemDialogProps {
  menuItem: MenuItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: MenuCategory[];
  recipes: Recipe[];
}

export function EditMenuItemDialog({ menuItem, open, onOpenChange, categories, recipes }: EditMenuItemDialogProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<EditMenuItemFormValues>({
    resolver: zodResolver(editMenuItemSchema),
  });

  React.useEffect(() => {
    if (menuItem) {
      form.reset({
        name: menuItem.name,
        description: menuItem.description,
        price: menuItem.price,
        category: menuItem.category,
        recipeId: menuItem.recipeId || 'none',
      });
    }
  }, [menuItem, form]);

  const onSubmit = async (data: EditMenuItemFormValues) => {
    if (!menuItem) return;

    setIsSubmitting(true);
    
    try {
      const menuItemRef = doc(db, "menuItems", menuItem.id);
      await updateDoc(menuItemRef, {
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        recipeId: data.recipeId === 'none' ? null : data.recipeId,
        updatedAt: serverTimestamp(),
      });

      toast({
        title: "Item Menu Diperbarui",
        description: `${data.name} telah berhasil diperbarui.`,
      });
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating menu item: ", error);
      toast({ variant: "destructive", title: "Error", description: "Tidak dapat memperbarui item menu." });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (!menuItem) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ubah Item Menu: {menuItem.name}</DialogTitle>
          <DialogDescription>
            Perbarui detail untuk item menu ini.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Iced Latte" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deskripsi</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Deskripsikan item menu" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Harga</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="cth. 25000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kategori</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={categories.length === 0}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={categories.length === 0 ? "Harap tambahkan kategori dulu" : "Pilih kategori"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="recipeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resep (opsional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={recipes.length === 0}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih resep (opsional)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Tanpa Resep (jangan lacak stok)</SelectItem>
                      {recipes.map((recipe) => (
                        <SelectItem key={recipe.id} value={recipe.id}>
                          {recipe.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

             <DialogFooter className="pt-8">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
