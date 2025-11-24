
"use client";

import { useState } from 'react';
import { useToast } from './use-toast';
import { useUser } from '@/firebase';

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
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Gagal Mengunggah',
        description: 'Autentikasi tidak ditemukan. Silakan muat ulang halaman.',
      });
      throw new Error('Pengguna tidak terautentikasi.');
    }
    
    setIsUploading(true);
    setUploadProgress(10); // Initial progress

    try {
        const compressedBlob = await compressImage(file);
        setUploadProgress(30);

        const formData = new FormData();
        const fileName = `${Date.now()}.jpeg`;
        const fullPath = `${pathPrefix}/${fileName}`;

        formData.append('file', compressedBlob, fileName);
        formData.append('path', fullPath);

        const idToken = await user.getIdToken(true);
        setUploadProgress(50);

        const response = await fetch('/api/upload-image', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${idToken}`,
            },
            body: formData,
        });

        setUploadProgress(80);

        const result = await response.json();

        if (!response.ok) {
            // Sekarang kita akan melempar galat dengan pesan dari server, apa pun itu.
            // Tidak ada lagi pesan galat umum di sisi klien.
            throw new Error(result.message || 'Gagal mengunggah gambar. Tidak ada pesan dari server.');
        }

        setUploadProgress(100);
        
        toast({
            title: 'Unggah Berhasil',
            description: 'Gambar telah berhasil diunggah.',
        });

        return result.downloadURL;

    } catch (error: any) {
        // Tangkap galat, tampilkan di toast, lalu lempar kembali
        // agar komponen pemanggil tahu bahwa terjadi kegagalan.
        console.error('Error during image upload:', error);
        toast({
            variant: 'destructive',
            title: 'Gagal Mengunggah Gambar',
            // Tampilkan pesan galat yang sebenarnya di toast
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
