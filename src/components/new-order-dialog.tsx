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

// Mock data is removed, we'll use empty arrays as placeholders
const mockTables: Table[] = [];

const newOrderSchema = z.object({
  customerName: z.string().min(1, { message: "Customer name is required." }),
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
  
  const form = useForm<NewOrderFormValues>({
    resolver: zodResolver(newOrderSchema),
  });

  const onSubmit = async (data: NewOrderFormValues) => {
    setIsSubmitting(true);
    // In a real app, you would save this to your database and likely transition
    // to a more detailed order creation screen to add items.
    console.log("Creating new order:", data);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Order Created",
      description: `New order for ${data.customerName} has been started.`,
    });

    const selectedTable = mockTables.find(t => t.id === data.tableId);
    
    // Add a notification
    addNotification({
        id: `notif-${Date.now()}`,
        customerName: data.customerName,
        tableName: selectedTable?.name || 'Takeaway',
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
          New Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create a new order</DialogTitle>
          <DialogDescription>
            Enter customer details to start a new order. You can add items next.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="customerName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. John Doe" {...field} />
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
                  <FormLabel>Table (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a table" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {mockTables.map((table) => (
                        <SelectItem key={table.id} value={table.id}>
                          {table.name} ({table.capacity} seats)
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
                    {isSubmitting ? "Creating..." : "Create Order"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
