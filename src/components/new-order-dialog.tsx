
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useNotification } from "@/contexts/notification-context";
import { Table } from "@/lib/types";

const newOrderSchema = z.object({
  customerName: z.string().min(1, { message: "Nama pelanggan wajib diisi." }),
  tableId: z.string().optional(),
});

type NewOrderFormValues = z.infer<typeof newOrderSchema>;

interface NewOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewOrderDialog({ open, onOpenChange }: NewOrderDialogProps) {
  const { toast } = useToast();
  const { addNotification } = useNotification();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [tables, setTables] = React.useState<Table[]>([]);
  
  const form = useForm<NewOrderFormValues>({
    resolver: zodResolver(newOrderSchema),
  });

  const onSubmit = async (data: NewOrderFormValues) => {
    setIsSubmitting(true);
    // In a real app, you would save this to your database and likely transition
    // to a more detailed order creation screen to add items.
    console.log("Membuat pesanan baru:", data);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Pesanan Dibuat",
      description: `Pesanan baru untuk ${data.customerName} telah dimulai.`,
    });

    const selectedTable = tables.find(t => t.id === data.tableId);
    
    // Add a notification
    addNotification({
        id: `notif-${Date.now()}`,
        customerName: data.customerName,
        tableName: selectedTable?.name || 'Bawa Pulang',
        read: false,
    })

    setIsSubmitting(false);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Pesanan Baru
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Buat pesanan baru</DialogTitle>
          <DialogDescription>
            Masukkan detail pelanggan untuk memulai pesanan baru. Anda dapat menambahkan item selanjutnya.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="customerName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Pelanggan</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Budi Doremi" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tableId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Meja (Opsional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih meja" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {tables.map((table) => (
                        <SelectItem key={table.id} value={table.id}>
                          {table.name} ({table.capacity} kursi)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Membuat..." : "Buat Pesanan"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    