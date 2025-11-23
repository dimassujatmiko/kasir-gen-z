
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { doc, updateDoc } from "firebase/firestore";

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
import { useToast } from "@/hooks/use-toast";
import { User, UserRole } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { Checkbox } from "./ui/checkbox";
import { roles } from "./invite-user-dialog";
import { useFirestore } from "@/firebase";

const editUserSchema = z.object({
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"], {
    required_error: "Silakan pilih peran.",
  }),
  branchIds: z.array(z.string()).nonempty({ message: "Silakan pilih setidaknya satu cabang." }),
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

interface EditUserDialogProps {
  userToEdit: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserUpdate: (updatedUser: User) => void;
}

export function EditUserDialog({ userToEdit, open, onOpenChange, onUserUpdate }: EditUserDialogProps) {
  const { toast } = useToast();
  const { availableBranches } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const db = useFirestore();
  
  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
  });
  
  React.useEffect(() => {
    if (userToEdit) {
      form.reset({
        role: userToEdit.role as Exclude<UserRole, 'owner'>,
        branchIds: userToEdit.branch_ids,
      });
    }
  }, [userToEdit, form]);

  const onSubmit = async (data: EditUserFormValues) => {
    if (!userToEdit) return;

    setIsSubmitting(true);

    try {
        const userRef = doc(db, "users", userToEdit.id);
        await updateDoc(userRef, {
            role: data.role,
            branch_ids: data.branchIds,
        });

        toast({
          title: "Pengguna Diperbarui",
          description: `Peran dan akses cabang ${userToEdit.name} telah diperbarui.`,
        });
        
        // The onSnapshot listener in the parent page will handle the UI update.
        // onUserUpdate is kept for potential optimistic updates in the future.
        onUserUpdate({ ...userToEdit, role: data.role, branch_ids: data.branchIds });

        onOpenChange(false);
    } catch (error) {
        console.error("Error updating user:", error);
        toast({
            variant: "destructive",
            title: "Gagal Memperbarui",
            description: "Terjadi kesalahan saat memperbarui data pengguna.",
        });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  if (!userToEdit) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ubah Pengguna: {userToEdit.name}</DialogTitle>
          <DialogDescription>
            Ubah peran dan akses cabang pengguna.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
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

            <FormField
                control={form.control}
                name="branchIds"
                render={() => (
                    <FormItem>
                        <div className="mb-4">
                            <FormLabel className="text-base">Akses Cabang</FormLabel>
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
                    {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
