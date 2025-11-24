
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "./ui/input";
import { useToast } from "@/hooks/use-toast";
import { UserRole, roles } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { Checkbox } from "./ui/checkbox";
import { useFirestore, useUser } from "@/firebase";
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";

const createCodeSchema = z.object({
  label: z.string().min(1, { message: "Label wajib diisi." }),
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"], {
    required_error: "Silakan pilih peran.",
  }),
  branchIds: z.array(z.string()).nonempty({ message: "Silakan pilih setidaknya satu cabang." }),
});

type CreateCodeFormValues = z.infer<typeof createCodeSchema>;


interface CreateInviteCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateInviteCodeDialog({ open, onOpenChange }: CreateInviteCodeDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { availableBranches } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<CreateCodeFormValues>({
    resolver: zodResolver(createCodeSchema),
    defaultValues: {
      label: "",
      branchIds: [],
      role: undefined,
    },
  });

  const onSubmit = async (data: CreateCodeFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "Tidak ada sesi pengguna." });
        return;
    }

    const userDocRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userDocRef);
    if (!userDoc.exists()) {
        toast({ variant: "destructive", title: "Error", description: "Dokumen pengguna tidak ditemukan." });
        return;
    }
    const tenantId = userDoc.data()?.tenant_id;
    if (!tenantId) {
        toast({ variant: "destructive", title: "Error", description: "ID Tenant tidak ditemukan." });
        return;
    }

    setIsSubmitting(true);
    
    try {
        const codePrefix = tenantId.substring(0, 4).toUpperCase();
        const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
        const newCodeId = `${codePrefix}-${randomPart}`;

        const inviteRef = doc(db, "invites", newCodeId);
        
        await setDoc(inviteRef, {
            ...data,
            tenant_id: tenantId,
            status: 'active',
            createdAt: serverTimestamp(),
        });
        
        toast({
            title: "Kode Undangan Dibuat",
            description: `Kode "${newCodeId}" untuk peran ${data.role} telah berhasil dibuat.`,
        });
        
        onOpenChange(false);
        form.reset();
        
    } catch (error: any) {
        console.error("Error creating invite code: ", error);
        toast({ variant: "destructive", title: "Gagal Membuat Kode", description: error.message || "Terjadi kesalahan." });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const selectableRoles = roles.filter(r => r.value !== 'owner' && r.value !== 'superadmin');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Buat Kode Undangan Baru</DialogTitle>
          <DialogDescription>
            Konfigurasikan peran dan akses cabang untuk kode baru ini.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label Kode</FormLabel>
                  <FormControl>
                    <Input placeholder="cth. Kasir Paruh Waktu" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Peran untuk Pengguna Baru</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih peran" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {selectableRoles.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          {role.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
                control={form.control}
                name="branchIds"
                render={() => (
                    <FormItem>
                        <div className="mb-4">
                            <FormLabel className="text-base">Akses Cabang</FormLabel>
                            <p className="text-sm text-muted-foreground">
                                Pengguna akan mendapatkan akses ke cabang yang dipilih.
                            </p>
                        </div>
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                          {availableBranches.map((branch) => (
                              <FormField
                                  key={branch.id}
                                  control={form.control}
                                  name="branchIds"
                                  render={({ field }) => (
                                      <FormItem
                                          key={branch.id}
                                          className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3"
                                      >
                                          <FormControl>
                                          <Checkbox
                                              checked={field.value?.includes(branch.id)}
                                              onCheckedChange={(checked) => {
                                              return checked
                                                  ? field.onChange([...(field.value || []), branch.id])
                                                  : field.onChange(
                                                      field.value?.filter(
                                                      (value) => value !== branch.id
                                                      )
                                                  )
                                              }}
                                          />
                                          </FormControl>
                                          <FormLabel className="font-normal leading-snug">
                                              {branch.name} <br/>
                                              <span className="text-xs text-muted-foreground -mt-1">{branch.location}</span>
                                          </FormLabel>
                                      </FormItem>
                                  )}
                              />
                          ))}
                        </div>
                        <FormMessage />
                    </FormItem>
                )}
            />
             <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Membuat..." : "Buat Kode Undangan"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
