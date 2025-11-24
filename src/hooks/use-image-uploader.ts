
"use client";

import { useState, useEffect } from 'react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useToast } from './use-toast';
import { useUser, useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { UserData } from '@/lib/types';

const MAX_FILE_SIZE_MB = 1;

export function useImageUploader() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [tenantId, setTenantId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.uid && db) {
      const userDocRef = doc(db, 'users', user.uid);
      getDoc(userDocRef).then((docSnap) => {
        if (docSnap.exists()) {
          const userData = docSnap.data() as UserData;
          setTenantId(userData.tenant_id);
        }
      });
    }
  }, [user, db]);

  const compressImage = (file: File | Blob): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject(new Error('Gagal mendapatkan konteks kanvas'));
            return;
          }

          let { width, height } = img;
          const MAX_WIDTH = 1280;
          const MAX_HEIGHT = 1280;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                if (blob.size / 1024 / 1024 > MAX_FILE_SIZE_MB) {
                   canvas.toBlob(
                       (blob2) => {
                           if(blob2) resolve(blob2)
                           else reject(new Error('Kompresi gagal'))
                       },
                       'image/jpeg',
                       0.7
                   )
                } else {
                    resolve(blob);
                }
              } else {
                reject(new Error('Kompresi gambar gagal.'));
              }
            },
            'image/jpeg',
            0.9
          );
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const uploadImage = async (file: File | Blob, path: string): Promise<string> => {
    if (!user || !tenantId) {
      toast({
        variant: 'destructive',
        title: 'Gagal Mengunggah',
        description: 'Autentikasi atau informasi tenant tidak ditemukan. Silakan muat ulang halaman.',
      });
      throw new Error('Pengguna atau tenantId tidak terautentikasi.');
    }
    
    setIsUploading(true);
    setUploadProgress(0);

    try {
        const compressedBlob = await compressImage(file);
        
        if (compressedBlob.size / 1024 / 1024 > MAX_FILE_SIZE_MB) {
            toast({
                variant: 'destructive',
                title: 'Ukuran Gambar Terlalu Besar',
                description: `Ukuran gambar setelah kompresi masih melebihi ${MAX_FILE_SIZE_MB}MB.`,
            });
            throw new Error(`Ukuran file melebihi ${MAX_FILE_SIZE_MB}MB`);
        }

        const storage = getStorage();
        const fileName = `${Date.now()}.jpeg`;
        const storageRef = ref(storage, `${path}/${fileName}`);
        
        setUploadProgress(30);
        await uploadBytes(storageRef, compressedBlob);
        setUploadProgress(70);
        
        const downloadURL = await getDownloadURL(storageRef);
        setUploadProgress(100);
        
        toast({
            title: 'Unggah Berhasil',
            description: 'Gambar telah berhasil diunggah.',
        });

        return downloadURL;

    } catch (error: any) {
        console.error('Error during image upload:', error);
        toast({
            variant: 'destructive',
            title: 'Gagal Mengunggah Gambar',
            description: error.message || 'Terjadi kesalahan yang tidak diketahui.',
        });
        throw error;
    } finally {
        setIsUploading(false);
        setUploadProgress(0);
    }
  };

  return { uploadImage, isUploading, uploadProgress };
}
