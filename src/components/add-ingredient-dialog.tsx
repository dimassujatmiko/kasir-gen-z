
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { collection, writeBatch, serverTimestamp, query, where, onSnapshot, doc } from "firebase/firestore";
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
import { IngredientCategory, Supplier } from "@/lib/types";
import { useBranch } from "@/contexts/branch-context";
import { useAuth } from "@/contexts/auth-context";
import { formatCurrency } from "@/lib/utils";
import { Card } from "./ui/card";

const addIngredientSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  category: z.string().min(1, "Kategori wajib diisi"),
  usage_unit: z.enum(['gram', 'ml', 'pcs', 'liter', 'kg']),
  purchase_unit: z.string().min(1, "Unit pembelian wajib diisi"),
  conversion_factor: z.coerce.number().positive("Konversi harus angka positif"),
  initial_purchase_quantity: z.coerce.number().positive("Jumlah awal harus angka positif."),
  price_per_purchase_unit: z.coerce.number().positive("Harga harus angka positif."),
  supplierId: z.string().min(1, "Pemasok wajib diisi"),
  min_stock_alert: z.coerce.number().min(0, "Stok minimum harus 0 atau lebih"),
});

type AddIngredientFormValues = z.infer<typeof addIngredientSchema>;

interface AddIngredientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddIngredientDialog({ open, onOpenChange, onSuccess }: AddIngredientDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [categories, setCategories] = React.useState<IngredientCategory[]>([]);
  const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);
  
  const form = useForm<AddIngredientFormValues>({
    resolver: zodResolver(addIngredientSchema),
    defaultValues: {
      name: "",
      category: "",
      purchase_unit: "",
      conversion_factor: 0,
      initial_purchase_quantity: 0,
      price_per_purchase_unit: 0,
      supplierId: "",
      min_stock_alert: 10,
    }
  });

  const { watch } = form;
  const initialPurchaseQuantity = watch("initial_purchase_quantity");
  const pricePerPurchaseUnit = watch("price_per_purchase_unit");
  const totalPurchasePrice = React.useMemo(() => {
    const quantity = initialPurchaseQuantity || 0;
    const price = pricePerPurchaseUnit || 0;
    return quantity * price;
  }, [initialPurchaseQuantity, pricePerPurchaseUnit]);


  React.useEffect(() => {
    if (!user?.tenant_id) return;

    const catQuery = query(collection(db, "ingredientCategories"), where("tenant_id", "==", user.tenant_id));
    const supQuery = query(collection(db, "suppliers"), where("tenant_id", "==", user.tenant_id));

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
  }, [user?.tenant_id]);


  const onSubmit = async (data: AddIngredientFormValues) => {
    if (!activeBranch || !user) {
        toast({ variant: "destructive", title: "Tidak ada cabang aktif atau sesi pengguna."});
        return;
    }
    setIsSubmitting(true);
    
    try {
      const batch = writeBatch(db);
      const total_purchase_price = data.initial_purchase_quantity * data.price_per_purchase_unit;

      // Calculate initial stock in usage units
      const initialStock = data.initial_purchase_quantity * data.conversion_factor;
      // Calculate cost per usage unit (HPP)
      const costPerUsageUnit = total_purchase_price / initialStock;

      // 1. Create the ingredient document
      const ingredientColRef = collection(db, "ingredients");
      const newIngredientRef = doc(ingredientColRef); // Create a reference with a new ID
      batch.set(newIngredientRef, {
          branch_id: activeBranch.id,
          tenant_id: user.tenant_id,
          name: data.name,
          category: data.category,
          stock: initialStock,
          usage_unit: data.usage_unit,
          purchase_unit: data.purchase_unit,
          conversion_factor: data.conversion_factor,
          cost_per_unit: costPerUsageUnit,
          last_purchase_price: total_purchase_price,
          supplierId: data.supplierId,
          min_stock_alert: data.min_stock_alert,
          createdAt: serverTimestamp(),
      });

      // 2. Create an expense record
      const expenseColRef = collection(db, "expenses");
      const newExpenseRef = doc(expenseColRef);
      batch.set(newExpenseRef, {
          date: new Date(),
          category: 'Pembelian Bahan Baku',
          description: `Pembelian awal: ${data.initial_purchase_quantity} ${data.purchase_unit} ${data.name}`,
          amount: total_purchase_price,
          branch_id: activeBranch.id,
          tenant_id: user.tenant_id,
          createdAt: serverTimestamp(),
      });

      // 3. Create a stock movement record
      const stockMovementColRef = collection(db, "stockMovements");
      const newStockMovementRef = doc(stockMovementColRef);
      batch.set(newStockMovementRef, {
          ingredientId: newIngredientRef.id,
          userId: user.id,
          type: 'stock-in',
          quantity: initialStock,
          notes: 'Pembelian stok awal',
          createdAt: serverTimestamp(),
          branch_id: activeBranch.id,
          tenant_id: user.tenant_id,
      });

      await batch.commit();
      
      toast({
        title: "Bahan Baku Ditambahkan",
        description: `${data.name} telah ditambahkan dan pengeluaran telah dicatat.`,
      });

      onSuccess?.();
      onOpenChange(false);
      form.reset();

    } catch (error) {
      console.error("Error adding ingredient:", error);
      toast({ variant: "destructive", title: "Error", description: "Gagal menambahkan bahan baku." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Tambah Bahan
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah Bahan Baku Baru</DialogTitle>
          <DialogDescription>
            Isi formulir di bawah untuk menambahkan bahan baku baru ke inventaris Anda.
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
                name="usage_unit"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Unit Pemakaian</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih unit"/>
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="gram">gram</SelectItem>
                            <SelectItem value="ml">ml</SelectItem>
                            <SelectItem value="pcs">pcs</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="liter">liter</SelectItem>
                        </SelectContent>
                    </Select>
                     <FormDescription>Unit yang digunakan dalam resep (cth. gram, ml).</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="purchase_unit"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Unit Pembelian</FormLabel>
                    <FormControl>
                        <Input placeholder="cth. dus, box, kg" {...field} />
                    </FormControl>
                     <FormDescription>Unit yang digunakan untuk membeli.</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                control={form.control}
                name="conversion_factor"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Konversi</FormLabel>
                    <FormControl>
                        <Input type="number" placeholder="cth. 1000" {...field} />
                    </FormControl>
                    <FormDescription>Jumlah unit pemakaian dalam 1 unit pembelian.</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="initial_purchase_quantity"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Jml Beli</FormLabel>
                        <FormControl>
                            <Input type="number" placeholder="cth. 1" {...field} />
                        </FormControl>
                        <FormDescription>Jumlah dalam unit pembelian.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="price_per_purchase_unit"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Harga / Unit Beli</FormLabel>
                        <FormControl>
                            <Input type="number" placeholder="cth. 200000" {...field} />
                        </FormControl>
                        <FormDescription>Harga untuk satu unit pembelian.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            <Card className="bg-muted/50 p-4">
                <div className="flex justify-between items-center">
                    <p className="text-sm font-medium">Total Harga Beli</p>
                    <p className="text-sm font-bold">{formatCurrency(totalPurchasePrice)}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Jumlah ini akan dicatat sebagai pengeluaran.</p>
            </Card>

            <FormField
              control={form.control}
              name="supplierId"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Pemasok</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={suppliers.length === 0}>
                      <FormControl>
                      <SelectTrigger>
                          <SelectValue placeholder={suppliers.length > 0 ? "Pilih pemasok" : "Harap tambahkan pemasok terlebih dahulu"} />
                      </SelectTrigger>
                      </FormControl>
                      <SelectContent>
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
                  <FormDescription>Terima peringatan saat stok mencapai level ini (dalam unit pemakaian).</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menambahkan..." : "Tambah & Catat Pengeluaran"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    