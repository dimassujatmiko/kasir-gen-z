
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon, PlusCircle } from "lucide-react";
import { collection, doc, getDoc, addDoc, serverTimestamp, onSnapshot, query, where } from "firebase/firestore";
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
import { useBranch } from "@/hooks/use-branch";
import { Expense, ExpenseCategory, UserData } from "@/lib/types";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Calendar } from "./ui/calendar";
import { cn } from "@/lib/utils";
import { useFirestore, useUser } from "@/firebase";

const addExpenseSchema = z.object({
  description: z.string().min(1, { message: "Deskripsi wajib diisi." }),
  amount: z.coerce.number().positive({ message: "Jumlah harus angka positif." }),
  category: z.string().min(1, { message: "Silakan pilih kategori." }),
  date: z.date({ required_error: "Tanggal wajib diisi."}),
});

type AddExpenseFormValues = z.infer<typeof addExpenseSchema>;

interface AddExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newExpense: Expense) => void;
}

export function AddExpenseDialog({ open, onOpenChange, onSuccess }: AddExpenseDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [categories, setCategories] = React.useState<ExpenseCategory[]>([]);
  
  const form = useForm<AddExpenseFormValues>({
    resolver: zodResolver(addExpenseSchema),
    defaultValues: {
      date: new Date(),
    },
  });

  React.useEffect(() => {
    if (!user) return;
    const fetchTenantData = async () => {
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) return;
        const tenantId = (userDocSnap.data() as UserData).tenant_id;

        const q = query(collection(db, "expenseCategories"), where("tenant_id", "==", tenantId));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setCategories(snapshot.docs.map(d => ({id: d.id, ...d.data()} as ExpenseCategory)));
        });
        return unsubscribe;
    }
    
    let unsubscribe: (()=>void) | undefined;
    fetchTenantData().then(unsub => { if(unsub) unsubscribe = unsub });

    return () => unsubscribe && unsubscribe();
  }, [user, db]);

  const onSubmit = async (data: AddExpenseFormValues) => {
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

        const newExpenseData: Omit<Expense, 'id'> = {
            tenant_id: tenantId,
            branch_id: activeBranch.id,
            description: data.description,
            amount: data.amount,
            category: data.category,
            date: data.date,
        };

        const docRef = await addDoc(collection(db, 'expenses'), {
            ...newExpenseData,
            createdAt: serverTimestamp(),
        });
        
        toast({
          title: "Pengeluaran Ditambahkan",
          description: `Pengeluaran untuk "${data.description}" telah berhasil ditambahkan.`,
        });

        if (onSuccess) {
            onSuccess({id: docRef.id, ...newExpenseData});
        }
        
        onOpenChange(false);
        form.reset({ date: new Date() });

    } catch (error) {
        console.error("Error adding expense: ", error);
        toast({ variant: "destructive", title: "Gagal Menambah Pengeluaran"});
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { onOpenChange(isOpen); if(!isOpen) form.reset({ date: new Date() }); }}>
      <DialogTrigger asChild>
        <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Tambah Pengeluaran
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Tambah Pengeluaran Baru</DialogTitle>
          <DialogDescription>
            Catat biaya operasional baru untuk cabang ini.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deskripsi</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Pembelian ATK" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Jumlah (Rp)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="cth. 150000" {...field} />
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
                   <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih kategori pengeluaran" />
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
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Tanggal Pengeluaran</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pilih tanggal</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date > new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Simpan Pengeluaran"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
