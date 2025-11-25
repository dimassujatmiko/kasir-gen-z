
"use client";

import { useState, useCallback } from 'react';
import { useToast } from './use-toast';
import { useUser } from '@/firebase';

export function useImageUploader() {
  const { user } = useUser();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileToDataUrl = (file: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
  }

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
    setUploadProgress(0); // Mulai progress bar

    try {
        setUploadProgress(25); // Set progress ke tahap awal
        const dataUrl = await fileToDataUrl(file);
        setUploadProgress(50); // Set progress setelah konversi ke base64

        const idToken = await user.getIdToken(true);
        const response = await fetch('/api/upload-image', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({ image: dataUrl, pathSubfolder }),
        });

        setUploadProgress(75); // Set progress setelah mengirim ke API

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengunggah gambar.');
        }
        
        toast({
            title: 'Unggah Berhasil',
            description: 'Gambar Anda telah berhasil disimpan.',
        });
        setUploadProgress(100); // Selesai
        return result.url;

    } catch (error: any) {
        console.error('Error in uploadImage hook:', error);
        toast({
            variant: 'destructive',
            title: 'Gagal Mengunggah Gambar',
            description: error.message,
        });
        throw error;
    } finally {
        setIsUploading(false);
    }
  };

  return { uploadImage, isUploading, uploadProgress };
}
