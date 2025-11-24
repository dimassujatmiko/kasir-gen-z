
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
import { useUser } from "@/firebase";

const inviteUserSchema = z.object({
  email: z.string().email({ message: "Silakan masukkan alamat email yang valid." }),
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"], {
    required_error: "Silakan pilih peran.",
  }),
  branchIds: z.array(z.string()).nonempty({ message: "Silakan pilih setidaknya satu cabang." }),
});

type InviteUserFormValues = z.infer<typeof inviteUserSchema>;


interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InviteUserDialog({ open, onOpenChange }: InviteUserDialogProps) {
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const { availableBranches } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<InviteUserFormValues>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      email: "",
      branchIds: [],
    },
  });

  const onSubmit = async (data: InviteUserFormValues) => {
    if (!currentUser) {
        toast({ variant: "destructive", title: "Error", description: "Tidak ada sesi pengguna." });
        return;
    }

    setIsSubmitting(true);
    
    try {
        const idToken = await currentUser.getIdToken(true); // Force refresh token
        const response = await fetch('/api/invite-user', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify(data),
        });

        const result = await response.json();

        if (response.ok) {
            toast({
                title: "Undangan Terkirim",
                description: result.message,
            });
            onOpenChange(false);
            form.reset();
        } else {
            throw new Error(result.message || "Gagal mengundang pengguna.");
        }
    } catch (error: any) {
        console.error("Error inviting user: ", error);
        toast({ variant: "destructive", title: "Gagal Mengundang", description: error.message || "Terjadi kesalahan." });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const selectableRoles = roles.filter(r => r.value !== 'owner' && r.value !== 'superadmin');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Undang Pengguna Baru</DialogTitle>
          <DialogDescription>
            Masukkan email pengguna, peran, dan akses cabang. Pengguna akan menerima email undangan untuk bergabung.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Pengguna</FormLabel>
                  <FormControl>
                    <Input placeholder="nama@email.com" {...field} />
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
                                  render={({ field }) => {
                                      return (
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
                                      )
                                  }}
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
                    {isSubmitting ? "Mengundang..." : "Kirim Undangan"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
