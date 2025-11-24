
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";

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
  FormDescription,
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
import type { Ingredient, IngredientCategory, Supplier, UserData } from "@/lib/types";

const editIngredientSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  category: z.string().min(1, "Kategori wajib diisi"),
  supplierId: z.string().optional(),
  min_stock_alert: z.coerce.number().min(0, "Stok minimum harus 0 atau lebih"),
});

type EditIngredientFormValues = z.infer<typeof editIngredientSchema>;

interface EditIngredientDialogProps {
  ingredient: Ingredient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditIngredientDialog({ ingredient, open, onOpenChange }: EditIngredientDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [categories, setCategories] = React.useState<IngredientCategory[]>([]);
  const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);

  const form = useForm<EditIngredientFormValues>({
    resolver: zodResolver(editIngredientSchema),
  });

  React.useEffect(() => {
    if (ingredient) {
      form.reset({
        name: ingredient.name,
        category: ingredient.category,
        supplierId: ingredient.supplierId || "none",
        min_stock_alert: ingredient.min_stock_alert,
      });
    }
  }, [ingredient, form]);

  React.useEffect(() => {
    if (!user) return;
    
    const fetchTenantData = async () => {
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) {
            console.error("User document not found");
            return;
        }
        const tenantId = (userDocSnap.data() as UserData).tenant_id;
        if (!tenantId) return;

        const catQuery = query(collection(db, "ingredientCategories"), where("tenant_id", "==", tenantId));
        const supQuery = query(collection(db, "suppliers"), where("tenant_id", "==", tenantId));

        const unsubCategories = onSnapshot(catQuery, (snapshot) => {
        setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as IngredientCategory)));
        });
        
        const unsubSuppliers = onSnapshot(supQuery, (snapshot) => {
        setSuppliers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier)));
        });

        return () => {
            unsubCategories();
            unsubSuppliers();
        };
    };
    
    fetchTenantData();

  }, [user, db]);
  
  if (!ingredient) return null;


  const onSubmit = async (data: EditIngredientFormValues) => {
    setIsSubmitting(true);
    
    try {
        const ingredientRef = doc(db, "ingredients", ingredient.id);
        await updateDoc(ingredientRef, {
            name: data.name,
            category: data.category,
            supplierId: data.supplierId === 'none' ? null : data.supplierId,
            min_stock_alert: data.min_stock_alert,
        });
      
        toast({
            title: "Bahan Baku Diperbarui",
            description: `${data.name} telah berhasil diperbarui.`,
        });

        onOpenChange(false);

    } catch (error) {
      console.error("Error updating ingredient:", error);
      toast({ variant: "destructive", title: "Error", description: "Gagal memperbarui bahan baku." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
            <DialogHeader>
                <DialogTitle>Ubah Bahan Baku: {ingredient.name}</DialogTitle>
                <DialogDescription>
                    Perbarui detail bahan baku. Stok dan informasi harga tidak dapat diubah di sini.
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Nama Bahan Baku</FormLabel>
                    <FormControl>
                        <Input placeholder="cth. Biji Kopi Arabika" {...field} />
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
                            <SelectValue placeholder={categories.length > 0 ? "Pilih kategori" : "Harap tambahkan kategori terlebih dahulu"} />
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
                name="supplierId"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Pemasok (Opsional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Pilih pemasok" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        <SelectItem value="none">Tanpa Pemasok</SelectItem>
                        {suppliers.map((sup) => (
                            <SelectItem key={sup.id} value={sup.id}>
                            {sup.name}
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
                name="min_stock_alert"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Peringatan Stok Minimum</FormLabel>
                    <FormControl>
                        <Input type="number" placeholder="cth. 100" {...field} />
                    </FormControl>
                    <FormDescription>Dalam unit pemakaian ({ingredient.usage_unit}).</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
                />

                <DialogFooter className="pt-4">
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
