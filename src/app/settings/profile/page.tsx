
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential, updateProfile } from "firebase/auth";
import { useAuth, useUser, useFirestore } from "@/firebase";
import { useImageUploader } from "@/hooks/use-image-uploader";
import { Progress } from "@/components/ui/progress";
import { doc, updateDoc } from "firebase/firestore";
import { ImageCropDialog } from "@/components/image-crop-dialog";

const profileSchema = z.object({
  name: z.string().min(1, { message: "Nama tidak boleh kosong." }),
  image: z.union([z.instanceof(File), z.instanceof(Blob)]).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, { message: "Kata sandi saat ini wajib diisi." }),
  newPassword: z.string().min(8, { message: "Kata sandi baru minimal 8 karakter." }),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Kata sandi baru tidak cocok.",
  path: ["confirmPassword"],
});


type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user, isUserLoading: isAuthLoading, refreshUser } = useUser();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isPasswordSubmitting, setIsPasswordSubmitting] = React.useState(false);
  const auth = useAuth();
  const db = useFirestore();
  const { uploadImage, isUploading, uploadProgress } = useImageUploader();
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [cropDialogOpen, setCropDialogOpen] = React.useState(false);
  const [originalImageSrc, setOriginalImageSrc] = React.useState<string | null>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      name: user?.displayName || "",
    },
  });
  
  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    }
  });

  React.useEffect(() => {
    if (user) {
      profileForm.reset({ name: user.displayName || "" });
      setImagePreview(user.photoURL);
    }
  }, [user, profileForm]);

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
    const file = fileInputRef.current?.files?.[0];
    const fileName = file ? file.name : 'cropped-image.png';
    const newFile = new File([croppedBlob], fileName, { type: croppedBlob.type });

    profileForm.setValue('image', newFile, { shouldDirty: true });
    setImagePreview(URL.createObjectURL(newFile));
  };


  const getInitials = (name: string | null | undefined) => {
    if (!name) return "";
    const names = name.split(" ");
    if (names.length > 1) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };
  
  const onProfileSubmit = async (data: ProfileFormValues) => {
    if (!user || !db) return;
    setIsSubmitting(true);
    
    try {
        let photoURL = user.photoURL;
        // Cek jika ada file gambar baru yang akan diunggah
        if(data.image && data.image instanceof File) {
            // Buat nama file yang unik untuk menghindari penimpaan dan masalah cache
            const timestamp = Date.now();
            const originalName = data.image.name.split('.').slice(0, -1).join('.');
            const fileExtension = data.image.name.split('.').pop();
            const uniqueFileName = `${originalName}_${timestamp}.${fileExtension}`;
            
            // Buat path lengkap termasuk nama file
            const fullPath = `users/${user.uid}/avatars/${uniqueFileName}`;
            
            // Panggil fungsi unggah dengan path yang sudah lengkap
            photoURL = await uploadImage(data.image, fullPath);
        }

        // Update Auth profile first
        await updateProfile(user, {
            displayName: data.name,
            photoURL: photoURL,
        });

        // Update Firestore profile
        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, {
            name: data.name,
            avatarUrl: photoURL,
        });
        
        toast({
          title: "Profil Diperbarui",
          description: "Informasi profil Anda telah berhasil diperbarui.",
        });

        // Trigger a refresh of the user data without reloading the page
        if(refreshUser) {
            await refreshUser();
        }
        
        profileForm.reset(profileForm.getValues());


    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "Gagal Memperbarui Profil",
            description: error.message || "Terjadi kesalahan."
        });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const onPasswordSubmit = async (data: PasswordFormValues) => {
    setIsPasswordSubmitting(true);
    const currentUser = auth.currentUser;

    if (!currentUser || !currentUser.email) {
      toast({ variant: "destructive", title: "Error", description: "Tidak masuk atau email tidak ditemukan." });
      setIsPasswordSubmitting(false);
      return;
    }

    try {
        const credential = EmailAuthProvider.credential(currentUser.email, data.currentPassword);
        await reauthenticateWithCredential(currentUser, credential);
        await updatePassword(currentUser, data.newPassword);

        toast({
            title: "Kata Sandi Diperbarui",
            description: "Kata sandi Anda telah berhasil diubah.",
        });
        passwordForm.reset();

    } catch (error) {
        console.error("Password change error:", error);
        toast({
            variant: "destructive",
            title: "Gagal Mengubah Kata Sandi",
            description: "Kata sandi saat ini yang Anda masukkan salah. Silakan coba lagi.",
        });
    } finally {
        setIsPasswordSubmitting(false);
    }
  };

  
  if (isAuthLoading || !user) {
    return (
        <div className="space-y-6">
            <Skeleton className="h-10 w-1/3" />
            <div className="grid gap-6 md:grid-cols-3">
                <Card className="md:col-span-1">
                    <CardHeader>
                        <Skeleton className="h-8 w-2/5" />
                        <Skeleton className="h-4 w-4/5" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col items-center gap-4">
                            <Skeleton className="h-32 w-32 rounded-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                </Card>
                <Card className="md:col-span-2">
                    <CardHeader>
                        <Skeleton className="h-8 w-2/5" />
                        <Skeleton className="h-4 w-4/5" />
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <div className="space-y-2">
                            <Skeleton className="h-5 w-24" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                         <div className="space-y-2">
                            <Skeleton className="h-5 w-24" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                         <div className="flex justify-end">
                            <Skeleton className="h-10 w-32" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
  }

  return (
    <>
      <ImageCropDialog 
        imageSrc={originalImageSrc}
        open={cropDialogOpen}
        onOpenChange={setCropDialogOpen}
        onSave={handleCropSave}
        aspectRatio={1}
      />
      <div className="space-y-6">
          <div>
              <h1 className="text-3xl font-bold tracking-tight font-headline">
                  Profil Saya
              </h1>
              <p className="text-muted-foreground">
                  Kelola detail akun pribadi dan kata sandi Anda.
              </p>
          </div>
          <Form {...profileForm}>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)}>
          <div className="grid gap-6 md:grid-cols-3">
              <Card className="md:col-span-1">
                  <CardHeader>
                      <CardTitle>Foto Profil</CardTitle>
                      <CardDescription>Perbarui avatar Anda.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <div className="flex flex-col items-center gap-4">
                          <Avatar className="h-32 w-32">
                              <AvatarImage src={imagePreview ?? undefined} alt={user.displayName ?? ''} />
                              <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                          </Avatar>
                           <Input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                          <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                              Ganti Foto
                          </Button>
                          {isUploading && <Progress value={uploadProgress} className="w-full" />}
                      </div >
                  </CardContent>
              </Card>
              <div className="md:col-span-2 flex flex-col gap-6">
                   <Card>
                      <CardHeader>
                          <CardTitle>Informasi Pribadi</CardTitle>
                          <CardDescription>Perbarui nama dan alamat email Anda.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                          <FormField
                              control={profileForm.control}
                              name="name"
                              render={({ field }) => (
                                  <FormItem>
                                  <FormLabel>Nama Lengkap</FormLabel>
                                  <FormControl>
                                      <Input placeholder="Nama lengkap Anda" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                  </FormItem>
                              )}
                          />
                          <FormItem>
                              <FormLabel>Alamat Email</FormLabel>
                              <FormControl>
                                  <Input value={user.email ?? ''} disabled />
                              </FormControl>
                              <p className="text-xs text-muted-foreground pt-1">
                                  Alamat email tidak dapat diubah.
                              </p>
                          </FormItem>
                          <FormItem>
                              <FormLabel>Nomor Telepon</FormLabel>
                              <FormControl>
                                  <Input value={user.phoneNumber || "Tidak tersedia"} disabled />
                              </FormControl>
                          </FormItem>
                      </CardContent>
                       <CardFooter className="flex justify-end">
                          <Button type="submit" disabled={!profileForm.formState.isDirty || isSubmitting || isUploading}>
                              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                          </Button>
                      </CardFooter>
                  </Card>
              </div>
          </div>
          </form>
          </Form>

          <Card>
              <Form {...passwordForm}>
                  <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}>
                       <CardHeader>
                          <CardTitle>Ubah Kata Sandi</CardTitle>
                          <CardDescription>Perbarui kata sandi akun Anda. Pastikan kata sandi kuat.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                          <FormField
                              control={passwordForm.control}
                              name="currentPassword"
                              render={({ field }) => (
                                  <FormItem>
                                  <FormLabel>Kata Sandi Saat Ini</FormLabel>
                                  <FormControl>
                                      <Input type="password" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                  </FormItem>
                              )}
                          />
                          <FormField
                              control={passwordForm.control}
                              name="newPassword"
                              render={({ field }) => (
                                  <FormItem>
                                  <FormLabel>Kata Sandi Baru</FormLabel>
                                  <FormControl>
                                      <Input type="password" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                  </FormItem>
                              )}
                          />
                          <FormField
                              control={passwordForm.control}
                              name="confirmPassword"
                              render={({ field }) => (
                                  <FormItem>
                                  <FormLabel>Konfirmasi Kata Sandi Baru</FormLabel>
                                  <FormControl>
                                      <Input type="password" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                  </FormItem>
                              )}
                          />
                      </CardContent>
                      <CardFooter className="flex justify-end">
                          <Button type="submit" disabled={isPasswordSubmitting}>
                              {isPasswordSubmitting ? "Menyimpan..." : "Ubah Kata Sandi"}
                          </Button>
                      </CardFooter>
                  </form>
              </Form>
          </Card>
      </div>
    </>
  );
}
