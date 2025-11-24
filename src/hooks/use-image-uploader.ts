
"use client";

import { useState, useCallback } from 'react';
import { useToast } from './use-toast';
import { useUser, useFirestore } from '@/firebase';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import type { UserData } from '@/lib/types';

const MAX_FILE_SIZE_MB = 1;

export function useImageUploader() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const getTenantId = useCallback(async (): Promise<string> => {
    if (!user || !db) {
      throw new Error('Pengguna tidak terautentikasi atau database tidak tersedia.');
    }
    const userDocRef = doc(db, "users", user.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (!userDocSnap.exists()) {
      throw new Error("Dokumen pengguna tidak ditemukan.");
    }
    const tenantId = (userDocSnap.data() as UserData).tenant_id;
    if (!tenantId) {
      throw new Error("Tenant ID tidak ditemukan pada profil pengguna.");
    }
    return tenantId;
  }, [user, db]);

  const compressImage = (file: File | Blob): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        if (!event.target?.result) {
          return reject(new Error('Gagal membaca file gambar.'));
        }
        const img = new Image();
        img.src = event.target.result as string;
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

  const uploadImage = async (file: File | Blob, pathSubfolder: string): Promise<string> => {
    if (!user) {
      const errorMsg = 'Pengguna tidak terautentikasi.';
      toast({
        variant: 'destructive',
        title: 'Gagal Mengunggah',
        description: errorMsg,
      });
      throw new Error(errorMsg);
    }
    
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const tenantId = await getTenantId();
      const storage = getStorage();
      const compressedBlob = await compressImage(file);
      
      const fileName = `${user.uid}-${Date.now()}-${Math.round(Math.random() * 1E9)}.jpeg`;
      // Ensure the path matches the storage rules exactly
      const storagePath = `tenants/${tenantId}/${pathSubfolder}/${fileName}`;
      const storageRef = ref(storage, storagePath);

      const uploadTask = uploadBytesResumable(storageRef, compressedBlob);

      return new Promise((resolve, reject) => {
        uploadTask.on('state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setUploadProgress(progress);
          },
          (error) => {
            console.error("Error during firebase storage upload: ", error);
            const errorDescription = error.code === 'storage/unauthorized'
              ? "Anda tidak memiliki izin untuk mengunggah ke lokasi ini. Periksa aturan keamanan Storage."
              : error.message;
            
            toast({
              variant: 'destructive',
              title: 'Gagal Mengunggah Gambar',
              description: errorDescription,
            });
            setIsUploading(false);
            reject(error);
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              
              // Save metadata to Firestore
              await addDoc(collection(db, "media"), {
                tenantId: tenantId,
                userId: user.uid,
                url: downloadURL,
                storagePath: storagePath,
                fileName: fileName,
                uploadedAt: serverTimestamp(),
              });

              setUploadProgress(100);
              setIsUploading(false);
              resolve(downloadURL);
            } catch (error) {
               console.error("Error getting download URL or saving metadata: ", error);
               toast({
                  variant: 'destructive',
                  title: 'Gagal Menyimpan Data Gambar',
                  description: 'Gambar berhasil diunggah, tetapi gagal menyimpan metadata.',
               });
               setIsUploading(false);
               reject(error);
            }
          }
        );
      });
    } catch (error: any) {
      console.error('Error in uploadImage function:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Memproses Gambar',
        description: error.message || 'Terjadi kesalahan yang tidak diketahui.',
      });
      setIsUploading(false);
      throw error;
    }
  };


  return { uploadImage, isUploading, uploadProgress };
}
