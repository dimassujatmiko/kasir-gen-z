
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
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
import { useToast } from "@/hooks/use-toast";
import { useBranch } from "@/contexts/branch-context";
import { Table as TableType } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";

const addTableSchema = z.object({
  name: z.string().min(1, { message: "Table name is required." }),
  capacity: z.coerce.number().positive({ message: "Capacity must be a positive number." }),
});

type AddTableFormValues = z.infer<typeof addTableSchema>;

interface AddTableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newTable: TableType) => void;
}

export function AddTableDialog({ open, onOpenChange, onSuccess }: AddTableDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddTableFormValues>({
    resolver: zodResolver(addTableSchema),
    defaultValues: {
      name: "",
      capacity: undefined,
    },
  });

  const onSubmit = async (data: AddTableFormValues) => {
    if (!activeBranch || !user) {
        toast({ variant: "destructive", title: "Error", description: "No active branch or user session found."});
        return;
    }
    setIsSubmitting(true);
    
    try {
        const docRef = await addDoc(collection(db, "tables"), {
            ...data,
            branch_id: activeBranch.id,
            tenant_id: user.tenant_id,
            createdAt: serverTimestamp(),
        });
        
        toast({
          title: "Table Added",
          description: `${data.name} has been added to your layout for ${activeBranch.name}.`,
        });

        if (onSuccess) {
            const newTableData = { 
                id: docRef.id, 
                ...data, 
                branch_id: activeBranch.id,
                tenant_id: user.tenant_id,
                createdAt: new Date() 
            } as unknown as TableType;
            onSuccess(newTableData);
        }

        onOpenChange(false);
        form.reset({ name: "", capacity: undefined });

    } catch (error) {
        console.error("Error adding table: ", error);
        toast({
            variant: "destructive",
            title: "Error adding table",
            description: "An unexpected error occurred. Please try again.",
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Table
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add a new table</DialogTitle>
          <DialogDescription>
            Enter the details for the new table.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Table Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Table 5, VIP Sofa" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="capacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Capacity</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g. 4" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Add Table"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
