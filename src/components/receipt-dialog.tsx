
"use client";

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from './ui/button';
import { Printer } from 'lucide-react';
import type { Order } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Separator } from './ui/separator';

interface ReceiptDialogProps {
  order: Order | null;
  activeBranch: { id: string; name: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ReceiptContent = React.forwardRef<HTMLDivElement, { order: Order; activeBranch: { id: string; name: string } | null }>(({ order, activeBranch }, ref) => {
    return (
        <div ref={ref} className="text-sm font-mono bg-white text-black p-4">
            <div className="text-center space-y-1 mb-4">
                <h3 className="text-lg font-bold">{activeBranch?.name}</h3>
                {/*<p className="text-xs">Jl. Kopi Enak No. 1, Jakarta</p>
                <p className="text-xs">021-12345678</p>*/}
            </div>
            
            <div className="flex justify-between border-t border-b border-dashed border-black py-1">
                <span>{order.createdAt.toLocaleDateString('id-ID')}</span>
                <span>{order.createdAt.toLocaleTimeString('id-ID')}</span>
            </div>

            <div className="my-2">
                <p>Kasir: {order.user_id}</p>
                <p>ID Pesanan: {order.id.substring(0, 8)}</p>
                <p>Pelanggan: {order.customerName}</p>
            </div>

            <Separator className="my-2 border-dashed border-black bg-transparent" />

            {order.items.map((item, index) => (
                <div key={index} className="space-y-1">
                    <p>{item.name}</p>
                    <div className="flex justify-between">
                        <span>{item.quantity} x {formatCurrency(item.price)}</span>
                        <span>{formatCurrency(item.quantity * item.price)}</span>
                    </div>
                </div>
            ))}
            
            <Separator className="my-2 border-dashed border-black bg-transparent" />
            
            <div className="space-y-1">
                <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Pajak (11%)</span>
                    <span>{formatCurrency(order.tax)}</span>
                </div>
                 <div className="flex justify-between">
                    <span>Servis (5%)</span>
                    <span>{formatCurrency(order.serviceCharge)}</span>
                </div>
            </div>

            <Separator className="my-2 border-dashed border-black bg-transparent" />

            <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
            </div>
            
            <div className="flex justify-between mt-1">
                <span>Metode Pembayaran</span>
                <span className='uppercase'>{order.paymentMethod}</span>
            </div>

            <div className="text-center mt-6 text-xs">
                <p>Terima kasih atas kunjungan Anda!</p>
            </div>
        </div>
    );
});
ReceiptContent.displayName = 'ReceiptContent';


export function ReceiptDialog({ order, activeBranch, open, onOpenChange }: ReceiptDialogProps) {
  const receiptRef = React.useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = receiptRef.current;
    if (content) {
      const printWindow = window.open('', '', 'height=600,width=800');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Struk</title>');
        printWindow.document.write('<style> body { font-family: monospace; font-size: 12px; } table { width: 100%; border-collapse: collapse; } td, th { padding: 2px; } </style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(content.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs p-0">
        <DialogHeader className='p-4 pb-0'>
          <DialogTitle>Struk Pesanan</DialogTitle>
        </DialogHeader>
        <div className="p-4">
            <ReceiptContent ref={receiptRef} order={order} activeBranch={activeBranch} />
        </div>
        <DialogFooter className="p-4 pt-0">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Tutup</Button>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4"/>
                Cetak
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
