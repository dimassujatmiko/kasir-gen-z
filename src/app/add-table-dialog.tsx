

"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { collection, addDoc, serverTimestamp, doc, getDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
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
import { useBranch } from "@/hooks/use-branch";
import { Table as TableType, User as UserType } from "@/lib/types";
import { useUser } from "@/firebase";

const addTableSchema = z.object({
  name: z.string().min(1, { message: "Nama meja wajib diisi." }),
  capacity: z.coerce.number().positive({ message: "Kapasitas harus angka positif." }),
});

type AddTableFormValues = z.infer<typeof addTableSchema>;

interface AddTableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newTable: TableType) => void;
}

export function AddTableDialog({ open, onOpenChange, onSuccess }: AddTableDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddTableFormValues>({
    resolver: zodResolver(addTableSchema),
    defaultValues: {
      name: "",
      capacity: '' as any,
    },
  });

  const onSubmit = async (data: AddTableFormValues) => {
    if (!activeBranch || !user) {
        toast({ variant: "destructive", title: "Error", description: "Tidak ada cabang aktif atau sesi pengguna ditemukan."});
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

        const docRef = await addDoc(collection(db, "tables"), {
            ...data,
            branch_id: activeBranch.id,
            tenant_id: tenantId,
            createdAt: serverTimestamp(),
        });
        
        toast({
          title: "Meja Ditambahkan",
          description: `${data.name} telah ditambahkan ke tata letak Anda untuk ${activeBranch.name}.`,
        });

        if (onSuccess) {
            const newTableData = { 
                id: docRef.id, 
                ...data, 
                branch_id: activeBranch.id,
                tenant_id: tenantId,
                createdAt: new Date() 
            } as unknown as TableType;
            onSuccess(newTableData);
        }

        onOpenChange(false);
        form.reset({ name: "", capacity: '' as any });

    } catch (error) {
        console.error("Error adding table: ", error);
        toast({
            variant: "destructive",
            title: "Error menambah meja",
            description: "Terjadi kesalahan tak terduga. Silakan coba lagi.",
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Tambah Meja
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Tambah meja baru</DialogTitle>
          <DialogDescription>
            Masukkan detail untuk meja baru.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Meja</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Meja 5, Sofa VIP" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="capacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kapasitas</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="cth. 4" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Tambah Meja"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    