
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { doc, updateDoc, serverTimestamp, increment } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { MenuCategory, MenuItem, Recipe } from "@/lib/types";
import { useImageUploader } from "@/hooks/use-image-uploader";
import { Progress } from "@/components/ui/progress";
import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { ImageCropDialog } from "@/components/image-crop-dialog";

const editMenuItemSchema = z.object({
  name: z.string().min(1, { message: "Nama item wajib diisi." }),
  description: z.string().min(1, { message: "Deskripsi wajib diisi." }),
  price: z.coerce.number().min(0, { message: "Harga harus angka positif." }),
  category: z.string({
    required_error: "Silakan pilih kategori.",
  }),
  image: z.union([z.instanceof(File), z.instanceof(Blob)]).optional(),
  recipeId: z.string().optional(),
});

type EditMenuItemFormValues = z.infer<typeof editMenuItemSchema>;

interface EditMenuItemDialogProps {
  menuItem: MenuItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: MenuCategory[];
  recipes: Recipe[];
  onSuccess: () => void;
}

export function EditMenuItemDialog({ menuItem, open, onOpenChange, categories, recipes, onSuccess }: EditMenuItemDialogProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { uploadImage, isUploading, uploadProgress } = useImageUploader();
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [cropDialogOpen, setCropDialogOpen] = React.useState(false);
  const [originalImageSrc, setOriginalImageSrc] = React.useState<string | null>(null);

  const form = useForm<EditMenuItemFormValues>({
    resolver: zodResolver(editMenuItemSchema),
  });

  const invalidateCache = async (tenantId: string) => {
    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        menuVersion: increment(1)
      });
      console.log('Menu version incremented.');
    } catch (error) {
      console.error("Failed to increment menu version:", error);
    }
  };

  React.useEffect(() => {
    if (menuItem) {
      form.reset({
        name: menuItem.name,
        description: menuItem.description,
        price: menuItem.price,
        category: menuItem.category,
        recipeId: menuItem.recipeId || 'none',
      });
      setImagePreview(menuItem.imageUrl);
    }
  }, [menuItem, form]);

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
    form.setValue('image', croppedBlob);
    setImagePreview(URL.createObjectURL(croppedBlob));
  };

  const onSubmit = async (data: EditMenuItemFormValues) => {
    if (!menuItem || !user) return;
    const tenantId = (user as any)?.tenant_id;
    if (!tenantId) {
      toast({ variant: "destructive", title: "Error", description: "Tenant ID tidak ditemukan." });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      let imageUrl = menuItem.imageUrl;
      if (data.image) {
        imageUrl = await uploadImage(data.image, `tenants/${tenantId}/menuItems`);
      }

      const menuItemRef = doc(db, "menuItems", menuItem.id);
      await updateDoc(menuItemRef, {
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        recipeId: data.recipeId === 'none' ? null : data.recipeId,
        imageUrl: imageUrl,
        updatedAt: serverTimestamp(),
      });

      await invalidateCache(tenantId);
      onSuccess();

      toast({
        title: "Item Menu Diperbarui",
        description: `${data.name} telah berhasil diperbarui.`,
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating menu item: ", error);
      toast({ variant: "destructive", title: "Error", description: "Tidak dapat memperbarui item menu." });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (!menuItem) return null;

  return (
    <>
      <ImageCropDialog
        imageSrc={originalImageSrc}
        open={cropDialogOpen}
        onOpenChange={setCropDialogOpen}
        onSave={handleCropSave}
        aspectRatio={3 / 2}
      />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Ubah Item Menu: {menuItem.name}</DialogTitle>
            <DialogDescription>
              Perbarui detail untuk item menu ini.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nama</FormLabel>
                    <FormControl>
                      <Input placeholder="cth. Iced Latte" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deskripsi</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Deskripsikan item menu" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormItem>
                <FormLabel>Gambar Item</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-4">
                      {imagePreview ? (
                          <Image src={imagePreview} alt="Pratinjau gambar" width={120} height={80} className="rounded-md object-cover h-20 w-30" />
                      ) : (
                          <div className="h-20 w-32 rounded-md bg-muted flex items-center justify-center">
                              <ImageIcon className="h-8 w-8 text-muted-foreground" />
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
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Harga</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="cth. 25000" {...field} />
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
                          <SelectValue placeholder={categories.length === 0 ? "Harap tambahkan kategori dulu" : "Pilih kategori"} />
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
                name="recipeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Resep (opsional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={recipes.length === 0}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih resep (opsional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Tanpa Resep (jangan lacak stok)</SelectItem>
                        {recipes.map((recipe) => (
                          <SelectItem key={recipe.id} value={recipe.id}>
                            {recipe.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-8">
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
