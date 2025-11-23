
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";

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
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { ExpenseCategory } from "@/lib/types";

const addCategorySchema = z.object({
  name: z.string().min(2, { message: "Nama kategori minimal 2 karakter." }),
});

type AddCategoryFormValues = z.infer<typeof addCategorySchema>;

interface AddExpenseCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newCategory: ExpenseCategory) => void;
}

export function AddExpenseCategoryDialog({ open, onOpenChange, onSuccess }: AddExpenseCategoryDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddCategoryFormValues>({
    resolver: zodResolver(addCategorySchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = async (data: AddCategoryFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Kesalahan Autentikasi", description: "Anda harus masuk." });
        return;
    }
    
    setIsSubmitting(true);
    
    const newCategory: ExpenseCategory = {
        id: `ec-${Date.now()}`,
        name: data.name,
        tenant_id: user.tenant_id,
    };

    // In a real app, you would perform a database operation here.
    console.log("Menambahkan kategori pengeluaran:", newCategory);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Kategori Ditambahkan",
      description: `Kategori "${data.name}" telah berhasil ditambahkan.`,
    });
    setIsSubmitting(false);
    onSuccess?.(newCategory);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { onOpenChange(isOpen); if(!isOpen) form.reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm">
            <PlusCircle className="mr-2 h-4 w-4" />
            Tambah Kategori
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Tambah Kategori Pengeluaran</DialogTitle>
          <DialogDescription>
            Masukkan nama untuk kategori pengeluaran baru.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Kategori</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Utilitas" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Tambah Kategori"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    