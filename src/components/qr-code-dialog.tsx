
"use client";

import React from 'react';
import QRCode from "react-qr-code";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Table } from '@/lib/types';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';

interface QrCodeDialogProps {
  table: Table | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QrCodeDialog({ table, open, onOpenChange }: QrCodeDialogProps) {
  const { user } = useAuth();
  const [qrUrl, setQrUrl] = React.useState("");

  React.useEffect(() => {
    if (typeof window !== 'undefined' && table && user) {
      const url = `${window.location.origin}/public-menu?tenant=${table.tenant_id}&branch=${table.branch_id}&table=${table.name}`;
      setQrUrl(url);
    }
  }, [table, user]);

  const downloadQR = () => {
    const svg = document.getElementById("qr-code-svg");
    if (!svg) return;
    
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");

      const downloadLink = document.createElement("a");
      downloadLink.download = `${table?.name?.replace(/\s/g, '_')}-qr-code.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  }

  if (!table) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Kode QR untuk {table.name}</DialogTitle>
          <DialogDescription>
            Pelanggan dapat memindai kode ini untuk melihat menu untuk meja ini.
          </DialogDescription>
        </DialogHeader>
        <div className="my-4 flex justify-center bg-white p-4 rounded-lg">
          {qrUrl && <QRCode id="qr-code-svg" value={qrUrl} />}
        </div>
        <div className="flex justify-center">
            <Button onClick={downloadQR}>
                <Download className="mr-2 h-4 w-4"/>
                Unduh PNG
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
