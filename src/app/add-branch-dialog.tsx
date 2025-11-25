
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle, Image as ImageIcon } from "lucide-react";
import { doc, runTransaction, collection, serverTimestamp } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import Image from "next/image";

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
import { useImageUploader } from "@/hooks/use-image-uploader";
import { Progress } from "@/components/ui/progress";
import { ImageCropDialog } from "@/components/image-crop-dialog";

const addBranchSchema = z.object({
  name: z.string().min(1, { message: "Nama cabang wajib diisi." }),
  location: z.string().min(1, { message: "Lokasi wajib diisi." }),
  phone: z.string().optional(),
  heroImage: z.union([z.instanceof(File), z.instanceof(Blob)]).optional(),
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
  const { user } = useUser();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { uploadImage, isUploading, uploadProgress } = useImageUploader();
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [cropDialogOpen, setCropDialogOpen] = React.useState(false);
  const [originalImageSrc, setOriginalImageSrc] = React.useState<string | null>(null);
  
  const form = useForm<AddBranchFormValues>({
    resolver: zodResolver(addBranchSchema),
    defaultValues: {
      name: "",
      location: "",
      phone: "",
      receiptFooter: "",
    },
  });
  
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImageSrc(reader.result as string);
        setCropDialogOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropSave = (croppedBlob: Blob) => {
    form.setValue('heroImage', croppedBlob);
    setImagePreview(URL.createObjectURL(croppedBlob));
  };

  const onSubmit = async (data: AddBranchFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Akses Ditolak", description: "Anda harus masuk untuk membuat cabang baru." });
        return;
    }

    setIsSubmitting(true);
    
    try {
        await runTransaction(db, async (transaction) => {
            const newBranchRef = doc(collection(db, "branches"));
            const userRef = doc(db, "users", user.uid);

            const userDoc = await transaction.get(userRef);
            if (!userDoc.exists()) {
                throw "Dokumen pengguna tidak ditemukan!";
            }

            const tenantId = userDoc.data().tenant_id;
            if (!tenantId) {
                 throw "Tenant ID pengguna tidak ditemukan!";
            }

            let heroImageUrl = `https://picsum.photos/seed/${data.name.replace(/\s/g, '')}/1200/400`;
            if(data.heroImage) {
                heroImageUrl = await uploadImage(data.heroImage, `branch_hero`);
            }

            transaction.set(newBranchRef, {
                tenant_id: tenantId,
                name: data.name,
                location: data.location,
                phone: data.phone || null,
                heroImageUrl: heroImageUrl,
                receiptFooter: data.receiptFooter || null,
                createdAt: serverTimestamp(),
            });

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
        setImagePreview(null);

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
    <>
    <ImageCropDialog
        imageSrc={originalImageSrc}
        open={cropDialogOpen}
        onOpenChange={setCropDialogOpen}
        onSave={handleCropSave}
        aspectRatio={16 / 9}
      />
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
            <FormItem>
              <FormLabel>Gambar Hero (Opsional)</FormLabel>
              <FormControl>
                <div className="flex items-center gap-4">
                    {imagePreview ? (
                        <Image src={imagePreview} alt="Pratinjau gambar" width={80} height={45} className="rounded-md object-cover h-12 w-20" />
                    ) : (
                        <div className="h-12 w-20 rounded-md bg-muted flex items-center justify-center">
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        </div>
                    )}
                    <Input type="file" accept="image/*" onChange={handleImageChange} className="flex-1" />
                </div>
              </FormControl>
              {isUploading && <Progress value={uploadProgress} className="mt-2" />}
              <FormMessage />
            </FormItem>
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
                <Button type="submit" disabled={isSubmitting || isUploading}>
                    {isSubmitting ? "Menyimpan..." : "Tambah Cabang"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
    </>
  );
}
