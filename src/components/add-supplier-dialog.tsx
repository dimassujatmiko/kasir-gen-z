
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { collection, addDoc, serverTimestamp, doc, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";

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
import { Textarea } from "@/components/ui/textarea";
import { UserData } from "@/lib/types";

const addSupplierSchema = z.object({
  name: z.string().min(1, { message: "Nama pemasok wajib diisi." }),
  contactPerson: z.string().min(1, { message: "Nama narahubung wajib diisi." }),
  phone: z.string().min(1, { message: "Nomor telepon wajib diisi." }),
  address: z.string().optional(),
});

type AddSupplierFormValues = z.infer<typeof addSupplierSchema>;

interface AddSupplierDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddSupplierDialog({ open, onOpenChange, onSuccess }: AddSupplierDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddSupplierFormValues>({
    resolver: zodResolver(addSupplierSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      phone: "",
      address: "",
    },
  });

  const onSubmit = async (data: AddSupplierFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "Tidak ada sesi pengguna." });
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

        await addDoc(collection(db, "suppliers"), {
            ...data,
            tenant_id: tenantId,
            createdAt: serverTimestamp(),
        });

        toast({
            title: "Pemasok Ditambahkan",
            description: `${data.name} telah ditambahkan ke daftar pemasok Anda.`,
        });
        
        onSuccess?.();
        onOpenChange(false);
        form.reset();

    } catch (error) {
        console.error("Error creating supplier:", error);
        toast({
            variant: "destructive",
            title: "Gagal Menambahkan Pemasok",
            description: "Terjadi kesalahan saat menyimpan data. Silakan coba lagi.",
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
            Tambah Pemasok
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah Pemasok Baru</DialogTitle>
          <DialogDescription>
            Masukkan detail untuk pemasok baru Anda.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Pemasok</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. PT Sinar Jaya Abadi" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="contactPerson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Narahubung</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Bapak Agus" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nomor Telepon</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. 08123456789" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Alamat (Opsional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Masukkan alamat lengkap pemasok" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Tambah Pemasok"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
