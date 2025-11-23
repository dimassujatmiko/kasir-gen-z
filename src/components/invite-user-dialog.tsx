"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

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
import { UserRole } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { Checkbox } from "./ui/checkbox";
import { useUser, useFirestore } from "@/firebase";

const inviteSchema = z.object({
  email: z.string().email({ message: "Silakan masukkan alamat email yang valid." }),
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"], {
    required_error: "Silakan pilih peran.",
  }),
  branchIds: z.array(z.string()).nonempty({ message: "Silakan pilih setidaknya satu cabang." }),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

export const roles: { value: Exclude<UserRole, "owner">; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "hr", label: "HR" },
  { value: "kasir", label: "Kasir" },
  { value: "barista", label: "Barista" },
  { value: "waiter", label: "Waiter" },
];

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InviteUserDialog({ open, onOpenChange }: InviteUserDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const db = useFirestore();
  const { activeBranch, availableBranches } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      branchIds: [],
    },
  });

  React.useEffect(() => {
    // For non-owners, automatically set the branch to the active one.
    // if (user?.role !== 'owner' && activeBranch) {
    //     form.setValue('branchIds', [activeBranch.id]);
    // }
    //  // When dialog opens/closes or user role changes, reset branch selection if needed.
    // if (!open) {
    //     form.reset({ email: "", role: undefined, branchIds: user?.role !== 'owner' && activeBranch ? [activeBranch.id] : [] });
    // }
  }, [user, activeBranch, form, open]);


  const onSubmit = async (data: InviteFormValues) => {
    // if (!user || !user.tenant_id) {
    //     toast({ variant: "destructive", title: "Error", description: "Tidak ada sesi pengguna atau ID tenant." });
    //     return;
    // }
    setIsSubmitting(true);
    
    try {
        await addDoc(collection(db, "users"), {
            email: data.email,
            role: data.role,
            branch_ids: data.branchIds,
            // tenant_id: user.tenant_id,
            tenant_id: '...',
            status: "invited", // Mark as invited
            createdAt: serverTimestamp(),
            // Default placeholder values, user will update on first login
            name: data.email.split('@')[0], 
            avatarUrl: `https://picsum.photos/seed/${data.email}/100/100`,
        });

        toast({
          title: "Pengguna Diundang",
          description: `Pengguna untuk ${data.email} telah dibuat. Mereka harus mendaftar menggunakan email ini untuk mendapatkan akses.`,
        });
        setIsSubmitting(false);
        onOpenChange(false);
        form.reset();
    } catch (error) {
        console.error("Error inviting user: ", error);
        toast({ variant: "destructive", title: "Gagal Mengundang", description: "Terjadi kesalahan saat menyimpan data undangan." });
        setIsSubmitting(false);
    }
  };
  
  const descriptionText = "Undang anggota baru dan tugaskan mereka ke satu atau lebih cabang.";
  // const descriptionText = user?.role === 'owner' 
  //   ? "Undang anggota baru dan tugaskan mereka ke satu atau lebih cabang." 
  //   : `Undang anggota baru ke ${activeBranch?.name}. Mereka harus mendaftar dengan email yang sama untuk mendapatkan akses.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Undang Pengguna
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Undang anggota tim baru</DialogTitle>
          <DialogDescription>{descriptionText}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="nama@contoh.com" {...field} />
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
                  <FormLabel>Peran</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih peran" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {roles.map((role) => (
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

            {true && ( // user?.role === 'owner'
                <FormField
                    control={form.control}
                    name="branchIds"
                    render={() => (
                        <FormItem>
                            <div className="mb-4">
                                <FormLabel className="text-base">Tetapkan ke Cabang</FormLabel>
                                <p className="text-sm text-muted-foreground">
                                    Pilih cabang yang dapat diakses oleh pengguna ini.
                                </p>
                            </div>
                            <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                              {availableBranches.map((branch) => (
                                  <FormField
                                      key={branch.id}
                                      control={form.control}
                                      name="branchIds"
                                      render={({ field }) => {
                                          return (
                                          <FormItem
                                              key={branch.id}
                                              className="flex flex-row items-start space-x-3 space-y-0"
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
                                              <FormLabel className="font-normal">
                                                  {branch.name} <span className="text-muted-foreground">({branch.location})</span>
                                              </FormLabel>
                                          </FormItem>
                                          )
                                      }}
                                  />
                              ))}
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            )}

             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Mengirim..." : "Kirim Undangan"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
