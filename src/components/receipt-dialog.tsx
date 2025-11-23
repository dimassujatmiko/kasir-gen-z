
"use client";

import React from 'react';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from './ui/button';
import { Printer } from 'lucide-react';
import type { Order, Branch } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Separator } from './ui/separator';

interface ReceiptDialogProps {
  order: Order | null;
  activeBranch: Branch | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderNumber?: number;
  change?: number;
  cashReceived?: number;
}

const ReceiptContent = React.forwardRef<HTMLDivElement, { order: Order; activeBranch: Branch | null, orderNumber?: number, change?: number, cashReceived?: number }>(({ order, activeBranch, orderNumber, change, cashReceived }, ref) => {
    const totalQty = order.items.reduce((acc, item) => acc + item.quantity, 0);

    return (
        <div ref={ref} className="text-sm font-mono bg-white text-black p-4">
             <div className="text-center space-y-2 mb-3">
                <div className="flex justify-center">
                    {activeBranch?.logoUrl ? (
                        <Image src={activeBranch.logoUrl} alt="Logo" width={48} height={48} className="h-12 w-12" />
                    ) : (
                        <svg role="img" viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6H6l-4 6v8h20v-8l-4-6z" />
                            <path d="M6 6V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />
                            <path d="M14 10h4" />
                        </svg>
                    )}
                </div>
                <h3 className="text-lg font-bold">{activeBranch?.name}</h3>
                <p className="text-xs">{activeBranch?.location}</p>
                <p className="text-xs">No. Telp 0812345678</p>
            </div>
            
            <Separator className="my-2 border-t-2 border-dashed border-black bg-transparent" />
            
            <div className="flex justify-between text-xs">
                <div>
                    <p>{order.createdAt.toLocaleDateString('id-ID')}</p>
                    <p>Kasir: {order.userName?.split(' ')[0]}</p>
                    <p>No: {orderNumber ? `#${orderNumber}` : order.id.substring(0, 8)}</p>
                </div>
                <div className="text-right">
                    <p>{order.createdAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                    <p>Plg: {order.customerName}</p>
                    <p>Meja: {order.tableName}</p>
                </div>
            </div>
            
            <Separator className="my-2 border-t-2 border-dashed border-black bg-transparent" />

            {order.items.map((item, index) => (
                <div key={item.menuItemId || index} className="mb-1">
                    <p className="font-bold">{item.name}</p>
                    <div className="flex justify-between">
                        <span>  {item.quantity} x {formatCurrency(item.price)}</span>
                        <span className="font-bold">{formatCurrency(item.quantity * item.price)}</span>
                    </div>
                </div>
            ))}
            
            <Separator className="my-2 border-t-2 border-dashed border-black bg-transparent" />
            
            <div className="space-y-1">
                <p>Total QTY : {totalQty}</p>
                 <div className="flex justify-between">
                    <span>Sub Total</span>
                    <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span>{formatCurrency(order.total)}</span>
                </div>
                {order.paymentMethod === 'cash' && (
                    <>
                        <div className="flex justify-between">
                            <span>Bayar (Cash)</span>
                            <span>{formatCurrency(cashReceived || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Kembali</span>
                            <span>{formatCurrency(change || 0)}</span>
                        </div>
                    </>
                )}
            </div>
            
            <Separator className="my-2 border-t-2 border-dashed border-black bg-transparent" />

            <div className="text-center mt-4 text-xs space-y-1">
                <p>{activeBranch?.receiptFooter || 'Terimakasih Telah Berbelanja'}</p>
                <p>Link Kritik dan Saran:</p>
                <p>com/e-receipt/{order.id.substring(0,18)}</p>
            </div>
        </div>
    );
});
ReceiptContent.displayName = 'ReceiptContent';


export function ReceiptDialog({ order, activeBranch, open, onOpenChange, orderNumber, change, cashReceived }: ReceiptDialogProps) {
  const receiptRef = React.useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = receiptRef.current;
    if (content) {
      const printWindow = window.open('', '', 'height=600,width=800');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Struk</title>');
        printWindow.document.write('<style> body { font-family: monospace; font-size: 12px; margin: 0; padding: 0; } @page { margin: 0; } </style>');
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

  const receiptWidth = activeBranch?.receipt_size === '58mm' ? 'max-w-[280px]' : 'max-w-xs';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${receiptWidth} p-0`}>
        <DialogHeader className='p-4 pb-0'>
          <DialogTitle>Struk Pesanan</DialogTitle>
        </DialogHeader>
        <div className="p-4">
            <ReceiptContent ref={receiptRef} order={order} activeBranch={activeBranch} orderNumber={orderNumber} change={change} cashReceived={cashReceived} />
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
