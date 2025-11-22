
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
import { useToast } from "@/hooks/use-toast";
import { User, UserRole } from "@/lib/types";
import { useBranch } from "@/contexts/branch-context";
import { Checkbox } from "./ui/checkbox";
import { roles } from "./invite-user-dialog";

const editUserSchema = z.object({
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"], {
    required_error: "Please select a role.",
  }),
  branchIds: z.array(z.string()).nonempty({ message: "Please select at least one branch." }),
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

    const updatedUser: User = {
        ...userToEdit,
        role: data.role,
        branch_ids: data.branchIds,
    };

    // In a real app, you would save this to your database.
    console.log("Updating user:", updatedUser);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "User Updated",
      description: `${userToEdit.name}'s role and branch access have been updated.`,
    });
    
    onUserUpdate(updatedUser);
    setIsSubmitting(false);
    onOpenChange(false);
  };
  
  if (!userToEdit) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit User: {userToEdit.name}</DialogTitle>
          <DialogDescription>
            Modify the user's role and branch access.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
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
                            <FormLabel className="text-base">Branch Access</FormLabel>
                            <p className="text-sm text-muted-foreground">
                                Select the branches this user will have access to.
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
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
