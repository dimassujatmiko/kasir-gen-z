
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PackagePlus } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import type { Ingredient, Expense, UserData } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { useUser, useFirestore } from "@/firebase";
import { doc, getDoc, writeBatch, serverTimestamp, collection, increment } from "firebase/firestore";

const restockSchema = z.object({
  quantityAdded: z.coerce.number().positive({ message: "Jumlah harus lebih besar dari 0." }),
  newPurchasePrice: z.coerce.number().positive({ message: "Harga harus angka positif." }),
});

type RestockFormValues = z.infer<typeof restockSchema>;

interface RestockIngredientDialogProps {
  ingredient: Ingredient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (newExpense: Expense) => void;
}

export function RestockIngredientDialog({ ingredient, open, onOpenChange, onSuccess }: RestockIngredientDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<RestockFormValues>({
    resolver: zodResolver(restockSchema),
  });

  const { watch, reset } = form;
  const quantityAdded = watch("quantityAdded");
  
  React.useEffect(() => {
    if (ingredient) {
      reset({
        quantityAdded: '' as any,
        newPurchasePrice: ingredient.last_purchase_price || 0,
      });
    }
  }, [ingredient, reset]);

  if (!ingredient) return null;

  const onSubmit = async (data: RestockFormValues) => {
    if (!user || !activeBranch || !db) {
      toast({ variant: "destructive", title: "Error", description: "Anda harus masuk dan memiliki cabang aktif." });
      return;
    }
    setIsSubmitting(true);
    
    try {
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
        const tenantId = (userDocSnap.data() as UserData).tenant_id;
        if (!tenantId) {
             toast({ variant: "destructive", title: "Error", description: "Tenant ID tidak ditemukan pada profil Anda." });
             setIsSubmitting(false);
             return;
        }

        const batch = writeBatch(db);
        const ingredientRef = doc(db, "ingredients", ingredient.id);
        const expenseRef = doc(collection(db, "expenses"));
        const stockMovementRef = doc(collection(db, "stockMovements"));

        const stockToAdd = data.quantityAdded * (ingredient.conversion_factor || 1);

        // 1. Update ingredient stock and last price
        batch.update(ingredientRef, {
            stock: increment(stockToAdd),
            last_purchase_price: data.newPurchasePrice,
        });

        // 2. Create expense record
        const newExpenseData: Omit<Expense, 'id'> = {
            date: new Date(),
            category: 'Pembelian Bahan Baku',
            description: `Stok ulang: ${data.quantityAdded} ${ingredient.purchase_unit || ingredient.usage_unit} ${ingredient.name}`,
            amount: data.newPurchasePrice,
            tenant_id: tenantId,
            branch_id: activeBranch.id,
        };
        batch.set(expenseRef, { ...newExpenseData, createdAt: serverTimestamp() });
        
        // 3. Create stock movement record
        batch.set(stockMovementRef, {
            ingredientId: ingredient.id,
            userId: user.uid,
            type: 'stock-in',
            quantity: stockToAdd,
            notes: `Pembelian ${data.quantityAdded} ${ingredient.purchase_unit || ingredient.usage_unit}`,
            createdAt: serverTimestamp(),
            branch_id: activeBranch.id,
            tenant_id: tenantId,
        });

        await batch.commit();
        
        toast({
        title: "Stok Diperbarui",
        description: `Stok untuk ${ingredient.name} telah diperbarui dan pengeluaran telah dicatat.`,
        });
        
        onSuccess({id: expenseRef.id, ...newExpenseData});
        onOpenChange(false);
    } catch(error) {
        console.error("Error restocking ingredient:", error);
        toast({ variant: "destructive", title: "Gagal Menambah Stok"});
    } finally {
        setIsSubmitting(false);
    }
  };

  const newTotalStock = (ingredient.stock || 0) + ((quantityAdded || 0) * (ingredient.conversion_factor || 1));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Stok Ulang: {ingredient.name}</DialogTitle>
          <DialogDescription>
            Tambahkan stok baru dan perbarui harga beli terakhir untuk bahan baku ini.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
                <div className="flex flex-col space-y-1.5">
                    <FormLabel>Stok Saat Ini</FormLabel>
                    <p className="font-semibold">{(ingredient.stock || 0).toLocaleString()} <span className="text-muted-foreground">{ingredient.usage_unit}</span></p>
                </div>
                 <div className="flex flex-col space-y-1.5">
                    <FormLabel>Total Stok Baru</FormLabel>
                    <p className="font-semibold text-primary">{newTotalStock.toLocaleString()} <span className="text-muted-foreground">{ingredient.usage_unit}</span></p>
                </div>
            </div>

            <FormField
              control={form.control}
              name="quantityAdded"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Jumlah Ditambahkan (dalam {ingredient.purchase_unit || ingredient.usage_unit})</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder={`cth. 1`} {...field} />
                  </FormControl>
                  {ingredient.purchase_unit && ingredient.conversion_factor && (
                     <FormDescription>
                        1 {ingredient.purchase_unit} = {ingredient.conversion_factor.toLocaleString()} {ingredient.usage_unit}
                     </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPurchasePrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Harga Pembelian Baru (untuk jumlah di atas)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="cth. 200000" {...field} />
                  </FormControl>
                  <FormDescription>
                    Total harga untuk jumlah yang baru Anda tambahkan. Ini akan membuat catatan pengeluaran.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                    <PackagePlus className="mr-2 h-4 w-4" />
                    {isSubmitting ? "Memperbarui Stok..." : "Perbarui Stok & Catat Pengeluaran"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
