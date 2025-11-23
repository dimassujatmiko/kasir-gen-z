
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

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
import { IngredientCategory } from "@/lib/types";

const addCategorySchema = z.object({
  name: z.string().min(2, { message: "Category name must be at least 2 characters." }),
});

type AddCategoryFormValues = z.infer<typeof addCategorySchema>;

interface AddIngredientCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newCategory: IngredientCategory) => void;
}

export function AddIngredientCategoryDialog({ open, onOpenChange, onSuccess }: AddIngredientCategoryDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddCategoryFormValues>({
    resolver: zodResolver(addCategorySchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = async (data: AddCategoryFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Authentication Error", description: "You must be logged in." });
        return;
    }
    
    setIsSubmitting(true);
    
    try {
        const docRef = await addDoc(collection(db, "ingredientCategories"), {
            tenant_id: user.tenant_id,
            name: data.name,
            createdAt: serverTimestamp(),
        });
        
        const newCategory: IngredientCategory = {
            id: docRef.id,
            name: data.name,
            tenant_id: user.tenant_id,
        };

        toast({
          title: "Category Added",
          description: `Category "${data.name}" has been successfully added.`,
        });

        onSuccess?.(newCategory);
        onOpenChange(false);
        form.reset();

    } catch (error) {
        console.error("Error adding ingredient category:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not add ingredient category."});
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { onOpenChange(isOpen); if(!isOpen) form.reset(); }}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Ingredient Category</DialogTitle>
          <DialogDescription>
            Enter the name for the new ingredient category.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Biji Kopi, Sirup, Susu" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Add Category"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
