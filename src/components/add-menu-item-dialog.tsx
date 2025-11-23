
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Textarea } from "./ui/textarea";
import { MenuCategory, Recipe } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";

const addMenuItemSchema = z.object({
  name: z.string().min(1, { message: "Nama item wajib diisi." }),
  description: z.string().min(1, { message: "Deskripsi wajib diisi." }),
  price: z.coerce.number().min(0, { message: "Harga harus angka positif." }),
  category: z.string({
    required_error: "Silakan pilih kategori.",
  }),
  image: z.any().optional(), // We are not handling file uploads yet
  recipeId: z.string().optional(),
});

type AddMenuItemFormValues = z.infer<typeof addMenuItemSchema>;

interface AddMenuItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: MenuCategory[];
  recipes: Recipe[];
}

export function AddMenuItemDialog({ open, onOpenChange, categories, recipes }: AddMenuItemDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddMenuItemFormValues>({
    resolver: zodResolver(addMenuItemSchema),
    defaultValues: {
      name: "",
      description: "",
      price: undefined,
      category: undefined,
      recipeId: undefined,
    }
  });
  
  const { register, control, reset } = form;

  const onSubmit = async (data: AddMenuItemFormValues) => {
    if (!user?.tenant_id) { // <-- GUARD CLAUSE
      toast({ variant: "destructive", title: "Error", description: "Pengguna tidak terautentikasi atau ID tenant tidak ada."});
      return;
    }
    setIsSubmitting(true);
    
    try {
      await addDoc(collection(db, "menuItems"), {
        tenant_id: user.tenant_id,
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        recipeId: data.recipeId === 'none' ? null : data.recipeId,
        // Placeholder for image. In a real app, you'd upload the image and get a URL.
        imageUrl: `https://picsum.photos/seed/${data.name.replace(/\s/g, '')}/600/400`,
        imageHint: data.name.toLowerCase().split(' ').slice(0,2).join(' '),
        createdAt: serverTimestamp(),
      });

      toast({
        title: "Item Menu Ditambahkan",
        description: `${data.name} telah ditambahkan ke menu.`,
      });
      onOpenChange(false);
      reset();
    } catch (error) {
      console.error("Error adding menu item: ", error);
      toast({ variant: "destructive", title: "Error", description: "Tidak dapat menambahkan item menu." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Tambah Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah item menu baru</DialogTitle>
          <DialogDescription>
            Masukkan detail untuk item baru untuk menambahkannya ke menu Anda.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={control}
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
              control={control}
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
            <FormItem>
                <FormLabel>Gambar Item (segera hadir)</FormLabel>
                <FormControl>
                    <Input type="file" {...register("image")} disabled />
                </FormControl>
                <FormMessage />
            </FormItem>
             <FormField
              control={control}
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
              control={control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kategori</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={categories.length === 0}>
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
              control={control}
              name="recipeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resep (opsional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={recipes.length === 0}>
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
                    {isSubmitting ? "Menambahkan..." : "Tambah Item Menu"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
