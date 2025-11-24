

"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import * as z from "zod";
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
import { PlusCircle, Trash2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Ingredient, User as UserType } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { addDoc, collection, onSnapshot, query, serverTimestamp, where, getDoc, doc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";

const recipeSchema = z.object({
  name: z.string().min(1, "Nama resep wajib diisi"),
  ingredients: z.array(z.object({
    ingredientId: z.string().min(1, "Silakan pilih bahan."),
    quantity: z.coerce.number().positive("Jumlah harus angka positif."),
  })).min(1, "Resep harus memiliki setidaknya satu bahan."),
});

type RecipeFormValues = z.infer<typeof recipeSchema>;

interface AddRecipeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AddRecipeDialog({ open, onOpenChange }: AddRecipeDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [ingredients, setIngredients] = React.useState<Ingredient[]>([]);

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      name: "",
      ingredients: [{ ingredientId: "", quantity: '' as any }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "ingredients",
  });
  
  React.useEffect(() => {
    if (!activeBranch) return;

    // Fetch ingredients for the currently active branch
    const q = query(collection(db, "ingredients"), where("branch_id", "==", activeBranch.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        setIngredients(snapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as Ingredient)));
    });
    return () => unsubscribe();
  }, [activeBranch, db]);


  const onSubmit = async (data: RecipeFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "Anda harus login untuk membuat resep." });
        return;
    }

    setIsSubmitting(true);
    
    try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
        const tenantId = (userDocSnap.data() as UserType).tenant_id;
        if (!tenantId) {
            toast({ variant: "destructive", title: "Error", description: "Tenant ID tidak ditemukan pada profil Anda." });
            setIsSubmitting(false);
            return;
        }

        await addDoc(collection(db, "recipes"), {
            ...data,
            tenant_id: tenantId,
            createdAt: serverTimestamp(),
        });

        toast({
          title: "Resep Dibuat",
          description: `Resep "${data.name}" telah berhasil dibuat.`,
        });

        onOpenChange(false);
        form.reset({
            name: "",
            ingredients: [{ ingredientId: "", quantity: '' as any }],
        });
    } catch(error) {
        console.error("Error creating recipe:", error);
        toast({ variant: "destructive", title: "Gagal Membuat Resep", description: "Terjadi kesalahan saat menyimpan resep." });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const getIngredientUnit = (id: string) => {
    const ingredient = ingredients.find(ing => ing.id === id);
    return ingredient?.usage_unit || "";
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
            <DialogTitle>Tambah Resep Baru</DialogTitle>
            <DialogDescription>
                Tentukan bahan dan takaran untuk resep baru. Bahan yang tersedia didasarkan pada inventaris cabang Anda saat ini ({activeBranch?.name}).
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-2">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nama Resep</FormLabel>
                            <FormControl>
                            <Input placeholder="cth. Resep Iced Latte" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <Separator />

                    <div>
                        <h3 className="text-md font-medium mb-3">Bahan-Bahan</h3>
                        <div className="space-y-4">
                        {fields.map((field, index) => (
                            <div key={field.id} className="flex items-end gap-2">
                            <FormField
                                control={form.control}
                                name={`ingredients.${index}.ingredientId`}
                                render={({ field }) => (
                                <FormItem className="flex-1">
                                    <FormLabel className="sr-only">Bahan</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={ingredients.length === 0}>
                                    <FormControl>
                                        <SelectTrigger>
                                        <SelectValue placeholder={ingredients.length > 0 ? "Pilih bahan" : "Tidak ada bahan"} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {ingredients.map((ing) => (
                                        <SelectItem key={ing.id} value={ing.id}>
                                            {ing.name}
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
                                name={`ingredients.${index}.quantity`}
                                render={({ field }) => (
                                <FormItem className="w-40">
                                    <FormLabel className="sr-only">Jumlah</FormLabel>
                                    <div className="flex items-center gap-2">
                                    <FormControl>
                                        <Input type="number" placeholder="cth. 18" {...field} />
                                    </FormControl>
                                    <span className="text-sm text-muted-foreground w-10 truncate">
                                        {getIngredientUnit(form.watch(`ingredients.${index}.ingredientId`))}
                                    </span>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <Button
                                type="button"
                                variant="destructive"
                                size="icon"
                                onClick={() => remove(index)}
                                disabled={fields.length <= 1}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </div>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => append({ ingredientId: "", quantity: '' as any })}
                            disabled={ingredients.length === 0}
                        >
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Tambah Bahan
                        </Button>
                         {ingredients.length === 0 && <p className="text-xs text-muted-foreground mt-2">Tidak ada bahan baku di inventaris cabang ini. Harap tambahkan bahan baku terlebih dahulu.</p>}
                        </div>
                        {form.formState.errors.ingredients && (
                            <p className="text-sm font-medium text-destructive mt-2">
                                {form.formState.errors.ingredients.message || form.formState.errors.ingredients.root?.message}
                            </p>
                        )}
                    </div>
                     <DialogFooter className="pt-4">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                        <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Menyimpan..." : "Simpan Resep"}
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
    </Dialog>
  );
}

    