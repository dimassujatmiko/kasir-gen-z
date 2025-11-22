
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PackagePlus } from "lucide-react";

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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { Ingredient, Expense } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";
import { useBranch } from "@/contexts/branch-context";

const restockSchema = z.object({
  quantityAdded: z.coerce.number().positive({ message: "Quantity must be greater than 0." }),
  newPurchasePrice: z.coerce.number().positive({ message: "Price must be a positive number." }),
});

type RestockFormValues = z.infer<typeof restockSchema>;

interface RestockIngredientDialogProps {
  ingredient: Ingredient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (newExpense: Expense) => void;
}

export function RestockIngredientDialog({ ingredient, open, onOpenChange, onSuccess }: RestockIngredientDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<RestockFormValues>({
    resolver: zodResolver(restockSchema),
  });

  const { watch, reset } = form;
  const quantityAdded = watch("quantityAdded");
  
  React.useEffect(() => {
    if (ingredient) {
      reset({
        quantityAdded: undefined,
        newPurchasePrice: ingredient.last_purchase_price,
      });
    }
  }, [ingredient, reset]);

  if (!ingredient) return null;

  const onSubmit = async (data: RestockFormValues) => {
    if (!user || !activeBranch) {
      toast({ variant: "destructive", title: "Error", description: "You must be logged in and have an active branch." });
      return;
    }
    setIsSubmitting(true);
    
    // In a real app, you would save this to your database.
    console.log("Restocking ingredient:", {
        ingredientId: ingredient.id,
        ...data
    });
    
    // Create an associated expense
    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      date: new Date(),
      category: 'Pembelian Bahan Baku',
      description: `Restock: ${data.quantityAdded} ${ingredient.purchase_unit || ingredient.usage_unit} of ${ingredient.name}`,
      amount: data.newPurchasePrice,
      tenant_id: user.tenant_id,
      branch_id: activeBranch.id,
    };
    
    console.log("Creating expense from restock:", newExpense);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Stock Updated",
      description: `Stock for ${ingredient.name} has been updated and an expense has been recorded.`,
    });
    setIsSubmitting(false);
    onSuccess(newExpense);
    onOpenChange(false);
  };

  const newTotalStock = (ingredient.stock || 0) + ((quantityAdded || 0) * (ingredient.conversion_factor || 1));


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Restock: {ingredient.name}</DialogTitle>
          <DialogDescription>
            Add new stock and update the last purchase price for this ingredient.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
                <div className="flex flex-col space-y-1.5">
                    <FormLabel>Current Stock</FormLabel>
                    <p className="font-semibold">{(ingredient.stock || 0).toLocaleString()} <span className="text-muted-foreground">{ingredient.usage_unit}</span></p>
                </div>
                 <div className="flex flex-col space-y-1.5">
                    <FormLabel>New Total Stock</FormLabel>
                    <p className="font-semibold text-primary">{newTotalStock.toLocaleString()} <span className="text-muted-foreground">{ingredient.usage_unit}</span></p>
                </div>
            </div>

            <FormField
              control={form.control}
              name="quantityAdded"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantity Added (in {ingredient.purchase_unit || ingredient.usage_unit})</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder={`e.g. 1`} {...field} />
                  </FormControl>
                  {ingredient.purchase_unit && ingredient.conversion_factor && (
                     <FormDescription>
                        1 {ingredient.purchase_unit} = {ingredient.conversion_factor.toLocaleString()} {ingredient.usage_unit}
                     </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPurchasePrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Total Purchase Price (for the quantity above)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g. 200000" {...field} />
                  </FormControl>
                  <FormDescription>
                    Total price for the quantity you just added. This will create an expense record.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                    <PackagePlus className="mr-2 h-4 w-4" />
                    {isSubmitting ? "Updating Stock..." : "Update Stock & Record Expense"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
