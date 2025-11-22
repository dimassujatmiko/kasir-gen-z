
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
import { UserRole, Branch } from "@/lib/types";
import { useBranch } from "@/contexts/branch-context";
import { useAuth } from "@/contexts/auth-context";
import { Checkbox } from "./ui/checkbox";

const inviteSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
  role: z.enum(["admin", "hr", "kasir", "barista", "waiter"], {
    required_error: "Please select a role.",
  }),
  branchIds: z.array(z.string()).nonempty({ message: "Please select at least one branch." }),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

const roles: { value: Exclude<UserRole, "owner">; label: string }[] = [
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
  const { user } = useAuth();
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
    if (user?.role !== 'owner' && activeBranch) {
        form.setValue('branchIds', [activeBranch.id]);
    }
     // When dialog opens/closes or user role changes, reset branch selection if needed.
    if (!open) {
        form.reset({ email: "", role: undefined, branchIds: user?.role !== 'owner' && activeBranch ? [activeBranch.id] : [] });
    }
  }, [user, activeBranch, form, open]);


  const onSubmit = async (data: InviteFormValues) => {
    setIsSubmitting(true);
    // In a real app, you would send an invitation email or add the user to a database.
    console.log("Inviting user:", data);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Invitation Sent",
      description: `An invitation has been sent to ${data.email}.`,
    });
    setIsSubmitting(false);
    onOpenChange(false);
    form.reset();
  };
  
  const descriptionText = user?.role === 'owner' 
    ? "Invite a new member and assign them to one or more branches." 
    : `Invite a new member to ${activeBranch?.name}. They will receive an email to set up their account.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Invite User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite a new team member</DialogTitle>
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
                    <Input placeholder="name@example.com" {...field} />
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

            {user?.role === 'owner' && (
                <FormField
                    control={form.control}
                    name="branchIds"
                    render={() => (
                        <FormItem>
                            <div className="mb-4">
                                <FormLabel className="text-base">Assign to Branches</FormLabel>
                                <p className="text-sm text-muted-foreground">
                                    Select the branches this user will have access to.
                                </p>
                            </div>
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
                            <FormMessage />
                        </FormItem>
                    )}
                />
            )}

             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Sending..." : "Send Invitation"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
