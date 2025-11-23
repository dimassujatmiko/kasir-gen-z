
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
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";

const addBranchSchema = z.object({
  name: z.string().min(1, { message: "Nama cabang wajib diisi." }),
  location: z.string().min(1, { message: "Lokasi wajib diisi." }),
});

type AddBranchFormValues = z.infer<typeof addBranchSchema>;

interface AddBranchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddBranchDialog({ open, onOpenChange, onSuccess }: AddBranchDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddBranchFormValues>({
    resolver: zodResolver(addBranchSchema),
    defaultValues: {
      name: "",
      location: "",
    },
  });

  const onSubmit = async (data: AddBranchFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Kesalahan Autentikasi", description: "Anda harus masuk." });
        return;
    }
    if (user.role !== 'owner') {
        toast({ variant: "destructive", title: "Akses Ditolak", description: "Hanya pemilik yang dapat membuat cabang baru." });
        return;
    }

    setIsSubmitting(true);
    
    const newBranch = {
        id: `branch-${Date.now()}`,
        name: data.name,
        location: data.location,
        tenant_id: user.tenant_id,
    };

    // In a real app, you would perform a database operation here.
    console.log("Menambahkan cabang:", newBranch);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Cabang Ditambahkan",
      description: `${data.name} telah ditambahkan ke bisnis Anda.`,
    });
    setIsSubmitting(false);
    onSuccess?.();
    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Tambah Cabang
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Tambah cabang baru</DialogTitle>
          <DialogDescription>
            Masukkan detail untuk cabang baru.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Cabang</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Kafe Gading Serpong" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lokasi</FormLabel>
                  <FormControl>
                    <Input type="text" placeholder="cth. Tangerang" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Menyimpan..." : "Tambah Cabang"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    

    