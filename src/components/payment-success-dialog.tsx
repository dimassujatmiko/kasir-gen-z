
"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "./ui/button";
import { CheckCircle, Printer, PlusCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PaymentSuccessDialogProps {
  open: boolean;
  onNewOrder: () => void;
  onPrintReceipt: () => void;
  change?: number;
}

export function PaymentSuccessDialog({
  open,
  onNewOrder,
  onPrintReceipt,
  change,
}: PaymentSuccessDialogProps) {

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onNewOrder(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center text-center">
          <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
          <DialogTitle className="text-2xl">Pembayaran Berhasil!</DialogTitle>
          <DialogDescription>
            Pesanan telah berhasil dibuat dan dikirim ke dapur.
          </DialogDescription>
        </DialogHeader>
        {change !== undefined && change >= 0 && (
            <div className="py-4 text-center">
                <p className="text-lg text-muted-foreground">Kembalian</p>
                <p className="text-4xl font-bold text-primary">{formatCurrency(change)}</p>
            </div>
        )}
        <DialogFooter className="grid grid-cols-2 gap-2 pt-4">
            <Button variant="outline" onClick={onPrintReceipt}>
                <Printer className="mr-2 h-4 w-4"/>
                Cetak Struk
            </Button>
            <Button onClick={onNewOrder}>
                <PlusCircle className="mr-2 h-4 w-4"/>
                Pesanan Baru
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
