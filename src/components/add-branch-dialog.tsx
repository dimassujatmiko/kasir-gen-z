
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
import { Branch, User } from "@/lib/types";

// Mock data is removed, we'll use empty arrays as placeholders
const mockBranches: Branch[] = [];
const mockUsers: User[] = [];

const addBranchSchema = z.object({
  name: z.string().min(1, { message: "Branch name is required." }),
  location: z.string().min(1, { message: "Location is required." }),
});

type AddBranchFormValues = z.infer<typeof addBranchSchema>;

interface AddBranchDialogProps {
  children?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AddBranchDialog({ open, onOpenChange, children, onSuccess }: AddBranchDialogProps) {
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
        toast({ variant: "destructive", title: "Authentication Error", description: "You must be logged in." });
        return;
    }
    if (user.role !== 'owner') {
        toast({ variant: "destructive", title: "Permission Denied", description: "Only owners can create new branches." });
        return;
    }

    setIsSubmitting(true);
    
    const newBranch = {
        id: `branch-${Date.now()}`,
        name: data.name,
        location: data.location,
        tenant_id: user.tenant_id,
    };

    // This would be a database operation
    // mockBranches.push(newBranch);
    
    // const ownerIndex = mockUsers.findIndex(u => u.id === user.id);
    // if(ownerIndex !== -1) {
    //     mockUsers[ownerIndex].branch_ids.push(newBranch.id);
    //     localStorage.setItem("multy_tenant_user", JSON.stringify(mockUsers[ownerIndex]));
    // }
    
    console.log("Adding branch:", newBranch);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Branch Added",
      description: `${data.name} has been added to your business.`,
    });
    setIsSubmitting(false);
    onSuccess();
    onOpenChange(false);
    form.reset();
  };

  const trigger = children ? (
    <DialogTrigger asChild>{children}</DialogTrigger>
  ) : (
    <DialogTrigger asChild>
      <Button>
        <PlusCircle className="mr-2 h-4 w-4" />
        Add Branch
      </Button>
    </DialogTrigger>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger}
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add a new branch</DialogTitle>
          <DialogDescription>
            Enter the details for the new branch.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Kafe Gading Serpong" {...field} />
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
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input type="text" placeholder="e.g. Tangerang" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Add Branch"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
