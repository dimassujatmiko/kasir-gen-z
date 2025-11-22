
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
import { useAuth } from "@/contexts/auth-context";

const setSalarySchema = z.object({
  salary: z.coerce.number().min(0, { message: "Salary must be a positive number." }),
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
  const { user: currentUser } = useAuth();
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
    if (!currentUser) {
        toast({ variant: "destructive", title: "Authentication Error" });
        return;
    }
    if (!['owner', 'admin'].includes(currentUser.role)) {
        toast({ variant: "destructive", title: "Permission Denied" });
        return;
    }

    setIsSubmitting(true);
    
    // In a real app, you would save this to your database
    console.log(`Updating salary for ${user.name} to ${data.salary}`);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Salary Updated",
      description: `The salary for ${user.name} has been updated.`,
    });
    
    setIsSubmitting(false);
    onSuccess(user, data.salary);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set Salary for {user.name}</DialogTitle>
          <DialogDescription>
            Enter the new monthly salary for this employee.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="salary"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monthly Salary (IDR)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g. 5000000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Salary"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
