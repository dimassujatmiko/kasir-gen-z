
"use client";

import { useState } from 'react';
import { useToast } from './use-toast';
import { useUser } from '@/firebase';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const MAX_FILE_SIZE_MB = 1;

export function useImageUploader() {
  const { user } = useUser();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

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

  const uploadImage = async (file: File | Blob, pathPrefix: string): Promise<string> => {
    return new Promise(async (resolve, reject) => {
        if (!user) {
            const error = new Error('Pengguna tidak terautentikasi.');
            toast({
                variant: 'destructive',
                title: 'Gagal Mengunggah',
                description: error.message,
            });
            return reject(error);
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const storage = getStorage();
            const compressedBlob = await compressImage(file);
            
            const fileName = `${Date.now()}-${Math.round(Math.random() * 1E9)}.jpeg`;
            const storagePath = `${pathPrefix}/${fileName}`;
            const storageRef = ref(storage, storagePath);

            const uploadTask = uploadBytesResumable(storageRef, compressedBlob);

            uploadTask.on('state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    setUploadProgress(progress);
                },
                (error) => {
                    console.error("Error during firebase storage upload: ", error);
                     toast({
                        variant: 'destructive',
                        title: 'Gagal Mengunggah Gambar',
                        description: error.message,
                    });
                    setIsUploading(false);
                    reject(error);
                },
                async () => {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    setUploadProgress(100);
                    setIsUploading(false);
                     toast({
                        title: 'Unggah Berhasil',
                        description: 'Gambar telah berhasil diunggah.',
                    });
                    resolve(downloadURL);
                }
            );

        } catch (error: any) {
            console.error('Error in uploadImage function:', error);
            toast({
                variant: 'destructive',
                title: 'Gagal Memproses Gambar',
                description: error.message || 'Terjadi kesalahan yang tidak diketahui.',
            });
            setIsUploading(false);
            reject(error);
        }
    });
  };


  return { uploadImage, isUploading, uploadProgress };
}
