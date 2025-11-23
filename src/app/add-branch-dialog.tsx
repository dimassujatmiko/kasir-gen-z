

"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { doc, runTransaction, collection, serverTimestamp } from "firebase/firestore";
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
import { useAuth } from "@/contexts/auth-context";
import { Textarea } from "./ui/textarea";

const addBranchSchema = z.object({
  name: z.string().min(1, { message: "Nama cabang wajib diisi." }),
  location: z.string().min(1, { message: "Lokasi wajib diisi." }),
  phone: z.string().optional(),
  heroImageUrl: z.string().url({ message: "Harap masukkan URL yang valid." }).optional().or(z.literal('')),
  receiptFooter: z.string().optional(),
});

type AddBranchFormValues = z.infer<typeof addBranchSchema>;

interface AddBranchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddBranchDialog({ open, onOpenChange, onSuccess }: AddBranchDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddBranchFormValues>({
    resolver: zodResolver(addBranchSchema),
    defaultValues: {
      name: "",
      location: "",
      phone: "",
      heroImageUrl: "",
      receiptFooter: "",
    },
  });

  const onSubmit = async (data: AddBranchFormValues) => {
    if (!user || user.role !== 'owner') {
        toast({ variant: "destructive", title: "Akses Ditolak", description: "Hanya pemilik yang dapat membuat cabang baru." });
        return;
    }

    setIsSubmitting(true);
    
    try {
        await runTransaction(db, async (transaction) => {
            const newBranchRef = doc(collection(db, "branches"));
            const userRef = doc(db, "users", user.id);

            // 1. Baca data pengguna terlebih dahulu (READ FIRST)
            const userDoc = await transaction.get(userRef);
            if (!userDoc.exists()) {
                throw "Dokumen pengguna tidak ditemukan!";
            }

            // 2. Lakukan semua operasi tulis (WRITE SECOND)
            // Buat cabang baru
            transaction.set(newBranchRef, {
                tenant_id: user.tenant_id,
                name: data.name,
                location: data.location,
                phone: data.phone || null,
                heroImageUrl: data.heroImageUrl || null,
                receiptFooter: data.receiptFooter || null,
                createdAt: serverTimestamp(),
            });

            // Perbarui branch_ids pemilik
            const currentBranchIds = userDoc.data().branch_ids || [];
            transaction.update(userRef, { 
                branch_ids: [...currentBranchIds, newBranchRef.id] 
            });
        });

        toast({
            title: "Cabang Berhasil Ditambahkan",
            description: `${data.name} telah dibuat dan akses telah diberikan kepada Anda.`,
        });
        
        onSuccess?.();
        onOpenChange(false);
        form.reset();

    } catch (error) {
        console.error("Error creating branch:", error);
        toast({
            variant: "destructive",
            title: "Gagal Menambahkan Cabang",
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
            Tambah Cabang
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah cabang baru</DialogTitle>
          <DialogDescription>
            Masukkan detail untuk cabang baru.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Cabang</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Kafe Gading Serpong" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lokasi</FormLabel>
                  <FormControl>
                    <Input type="text" placeholder="cth. Tangerang" {...field} />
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
                  <FormLabel>Nomor Telepon (Opsional)</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="cth. 021-555-1234" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="heroImageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL Gambar Hero (Opsional)</FormLabel>
                  <FormControl>
                    <Input type="url" placeholder="https://..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="receiptFooter"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teks Footer Struk (Opsional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="cth. Terima kasih atas kunjungan Anda!" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Tambah Cabang"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
