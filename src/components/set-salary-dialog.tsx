
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import type { User } from "@/lib/types";
import { useUser, useFirestore } from "@/firebase";
import { doc, updateDoc } from "firebase/firestore";

const setSalarySchema = z.object({
  salary: z.coerce.number().min(0, { message: "Gaji harus angka positif." }),
});

type SetSalaryFormValues = z.infer<typeof setSalarySchema>;

interface SetSalaryDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (user: User, newSalary: number) => void;
}

export function SetSalaryDialog({ user, open, onOpenChange, onSuccess }: SetSalaryDialogProps) {
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const db = useFirestore();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<SetSalaryFormValues>({
    resolver: zodResolver(setSalarySchema),
  });

  React.useEffect(() => {
    if (user) {
      form.reset({ salary: user.salary || 0 });
    }
  }, [user, form]);

  if (!user) return null;

  const onSubmit = async (data: SetSalaryFormValues) => {
    if (!currentUser || !db) {
        toast({ variant: "destructive", title: "Kesalahan Autentikasi" });
        return;
    }
    if (!['owner', 'admin', 'hr'].includes(currentUser.role)) {
        toast({ variant: "destructive", title: "Akses Ditolak" });
        return;
    }

    setIsSubmitting(true);
    
    try {
        const userDocRef = doc(db, 'users', user.id);
        await updateDoc(userDocRef, {
            salary: data.salary,
        });

        toast({
          title: "Gaji Diperbarui",
          description: `Gaji untuk ${user.name} telah diperbarui.`,
        });
        
        onSuccess(user, data.salary);

    } catch (error) {
        console.error("Error updating salary: ", error);
        toast({ variant: "destructive", title: "Gagal Memperbarui Gaji" });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atur Gaji untuk {user.name}</DialogTitle>
          <DialogDescription>
            Masukkan gaji bulanan baru untuk karyawan ini.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="salary"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gaji Bulanan (IDR)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="cth. 5000000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan Gaji"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
