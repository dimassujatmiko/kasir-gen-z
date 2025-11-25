
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import Image from "next/image";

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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Branch } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useImageUploader } from "@/hooks/use-image-uploader";
import { Progress } from "@/components/ui/progress";
import { ImageIcon } from "lucide-react";
import { ImageCropDialog } from "@/components/image-crop-dialog";

const editBranchSchema = z.object({
  name: z.string().min(1, { message: "Nama cabang wajib diisi." }),
  location: z.string().min(1, { message: "Lokasi wajib diisi." }),
  phone: z.string().optional(),
  receipt_size: z.enum(['58mm', '80mm']).optional(),
  heroImage: z.union([z.instanceof(File), z.instanceof(Blob)]).optional(),
  receiptFooter: z.string().optional(),
});

type EditBranchFormValues = z.infer<typeof editBranchSchema>;

interface EditBranchDialogProps {
  branch: Branch | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function EditBranchDialog({ branch, open, onOpenChange, onSuccess }: EditBranchDialogProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { uploadImage, isUploading, uploadProgress } = useImageUploader();
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [cropDialogOpen, setCropDialogOpen] = React.useState(false);
  const [originalImageSrc, setOriginalImageSrc] = React.useState<string | null>(null);

  const form = useForm<EditBranchFormValues>({
    resolver: zodResolver(editBranchSchema),
  });

  React.useEffect(() => {
    if (branch) {
      form.reset({
        name: branch.name,
        location: branch.location,
        phone: branch.phone || '',
        receipt_size: branch.receipt_size || '80mm',
        receiptFooter: branch.receiptFooter || '',
      });
      setImagePreview(branch.heroImageUrl || null);
    }
  }, [branch, form]);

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


  const onSubmit = async (data: EditBranchFormValues) => {
    if (!branch) return;

    setIsSubmitting(true);
    
    try {
        let heroImageUrl = branch.heroImageUrl;
        if (data.heroImage) {
            heroImageUrl = await uploadImage(data.heroImage, `branch_hero`);
        }

        const branchRef = doc(db, "branches", branch.id);
        await updateDoc(branchRef, {
            name: data.name,
            location: data.location,
            phone: data.phone || null,
            receipt_size: data.receipt_size,
            heroImageUrl: heroImageUrl,
            receiptFooter: data.receiptFooter || null,
            updatedAt: serverTimestamp(),
        });

        toast({
            title: "Cabang Diperbarui",
            description: `Informasi untuk cabang ${data.name} telah diperbarui.`,
        });
        
        onSuccess?.();
        onOpenChange(false);

    } catch (error) {
        console.error("Error updating branch:", error);
        toast({
            variant: "destructive",
            title: "Gagal Memperbarui Cabang",
            description: "Terjadi kesalahan saat menyimpan data. Silakan coba lagi.",
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  if (!branch) return null;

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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Cabang: {branch.name}</DialogTitle>
            <DialogDescription>
              Perbarui detail untuk cabang ini.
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
              <FormField
                control={form.control}
                name="receipt_size"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Ukuran Kertas Struk</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="58mm" />
                          </FormControl>
                          <FormLabel className="font-normal">58mm</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="80mm" />
                          </FormControl>
                          <FormLabel className="font-normal">80mm</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                  <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                  <Button type="submit" disabled={isSubmitting || isUploading}>
                      {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                  </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
