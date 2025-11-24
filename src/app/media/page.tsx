
"use client";

import React from "react";
import { collection, query, where, onSnapshot, deleteDoc, doc, writeBatch, getDoc } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import { useUser, useFirestore, getSdks } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import type { MediaItem, UserData } from "@/lib/types";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { PlusCircle, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useImageUploader } from "@/hooks/use-image-uploader";
import { Progress } from "@/components/ui/progress";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function MediaManagerPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const { uploadImage, isUploading, uploadProgress } = useImageUploader();

  const [mediaItems, setMediaItems] = React.useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<MediaItem | null>(null);

  React.useEffect(() => {
    if (!user) {
      if (!isLoading) setIsLoading(false);
      return;
    }

    const fetchTenantIdAndSubscribe = async () => {
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (!userDocSnap.exists()) {
        setIsLoading(false);
        return;
      }
      const tenantId = (userDocSnap.data() as UserData).tenant_id;
      if (!tenantId) {
        setIsLoading(false);
        return;
      }

      const q = query(
        collection(db, "media"),
        where("tenantId", "==", tenantId)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const items = snapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as MediaItem)
        );
        setMediaItems(items);
        setIsLoading(false);
      }, (error) => {
        console.error("Error fetching media items:", error);
        toast({
            variant: "destructive",
            title: "Gagal memuat media",
            description: error.message
        });
        setIsLoading(false);
      });
      return unsubscribe;
    };

    let unsubscribe: (() => void) | undefined;
    fetchTenantIdAndSubscribe().then(unsub => {
        if(unsub) unsubscribe = unsub;
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [user, db, toast]);
  
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
        // useImageUploader will handle the upload and metadata creation
        await uploadImage(file, "menuItems");
        toast({ title: "Gambar berhasil diunggah." });
    } catch (error) {
        console.error("Upload failed from media manager:", error);
        // Toast is already shown in the hook
    } finally {
        // Clear the file input
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !user) return;
    const { storage } = getSdks();
    
    try {
        // Create a reference to the file to delete
        const fileRef = ref(storage, deleteTarget.storagePath);

        // Delete the file
        await deleteObject(fileRef);

        // Delete the Firestore document
        await deleteDoc(doc(db, "media", deleteTarget.id));

        toast({
            title: "Gambar Dihapus",
            description: "Gambar telah berhasil dihapus dari penyimpanan.",
        });

    } catch (error: any) {
         console.error("Error deleting image: ", error);
         // If file not found in storage, still allow deleting firestore doc
         if (error.code === 'storage/object-not-found') {
             await deleteDoc(doc(db, "media", deleteTarget.id));
             toast({
                variant: 'default',
                title: "Catatan Dihapus",
                description: "File tidak ditemukan di storage, tapi catatan berhasil dihapus.",
            });
         } else {
            toast({
                variant: "destructive",
                title: "Gagal Menghapus Gambar",
                description: error.message || "Terjadi kesalahan.",
            });
         }
    } finally {
        setDeleteTarget(null);
    }
  };


  return (
    <>
    <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Anda yakin ingin menghapus gambar ini?"
        description="Tindakan ini akan menghapus gambar secara permanen. Jika gambar ini sedang digunakan oleh item menu, gambarnya akan rusak. Tindakan ini tidak bisa dibatalkan."
    />
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            File Manager
          </h1>
          <p className="text-muted-foreground">
            Kelola semua gambar untuk menu Anda di satu tempat.
          </p>
        </div>
        <div>
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileUpload}
            />
            <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                <PlusCircle className="mr-2 h-4 w-4" />
                {isUploading ? "Mengunggah..." : "Unggah Gambar"}
            </Button>
        </div>
      </div>
      {isUploading && <Progress value={uploadProgress} className="w-full" />}

      <Card>
        <CardHeader>
          <CardTitle>Galeri Media</CardTitle>
          <CardDescription>
            Semua gambar yang telah diunggah untuk menu Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {Array.from({length: 12}).map((_, i) => (
                    <div key={i} className="aspect-square">
                        <Skeleton className="w-full h-full rounded-md"/>
                    </div>
                ))}
            </div>
          ) : mediaItems.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {mediaItems.map((item) => (
                <div key={item.id} className="group relative aspect-square">
                  <Image
                    src={item.url}
                    alt={item.fileName}
                    fill
                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 25vw, 16vw"
                    className="object-cover rounded-md"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-md">
                     <Button variant="destructive" size="icon" onClick={() => setDeleteTarget(item)}>
                        <Trash2 className="h-5 w-5"/>
                        <span className="sr-only">Hapus gambar</span>
                     </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground">Belum ada gambar yang diunggah.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </>
  );
}
