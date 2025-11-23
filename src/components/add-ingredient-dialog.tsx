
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
  FormDescription,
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
import { IngredientCategory } from "@/lib/types";
import { useBranch } from "@/contexts/branch-context";

const addIngredientSchema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
  usage_unit: z.enum(['gram', 'ml', 'pcs', 'liter', 'kg']),
  purchase_unit: z.string().min(1, "Purchase unit is required"),
  conversion_factor: z.coerce.number().positive("Conversion must be a positive number"),
  initial_purchase_quantity: z.coerce.number().positive("Initial quantity must be a positive number."),
  total_purchase_price: z.coerce.number().positive("Total price must be a positive number."),
});

type AddIngredientFormValues = z.infer<typeof addIngredientSchema>;

interface AddIngredientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddIngredientDialog({ open, onOpenChange }: AddIngredientDialogProps) {
  const { toast } = useToast();
  const { activeBranch } = useBranch();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [categories, setCategories] = React.useState<IngredientCategory[]>([]);
  
  const form = useForm<AddIngredientFormValues>({
    resolver: zodResolver(addIngredientSchema),
    defaultValues: {
      name: "",
      category: "",
      purchase_unit: "",
      conversion_factor: undefined,
      initial_purchase_quantity: undefined,
      total_purchase_price: undefined,
    }
  });

  const onSubmit = async (data: AddIngredientFormValues) => {
    if (!activeBranch) {
        toast({ variant: "destructive", title: "No active branch selected."});
        return;
    }
    setIsSubmitting(true);
    
    // Calculate initial stock in usage units
    const initialStock = data.initial_purchase_quantity * data.conversion_factor;
    // Calculate cost per usage unit (HPP)
    const costPerUsageUnit = data.total_purchase_price / initialStock;

    const newIngredient = {
        id: `ing-${Date.now()}`,
        branch_id: activeBranch.id,
        name: data.name,
        category: data.category,
        stock: initialStock,
        usage_unit: data.usage_unit,
        purchase_unit: data.purchase_unit,
        conversion_factor: data.conversion_factor,
        cost_per_unit: costPerUsageUnit,
        last_purchase_price: data.total_purchase_price,
        // Other fields like supplierId, min_stock_alert would be set here too
        supplierId: 'sup-1', // Placeholder
        min_stock_alert: 100, // Placeholder
    };

    // In a real app, you would save this to your database.
    console.log("Adding ingredient:", newIngredient);
    
    // Also create an expense record
    const newExpense = {
        id: `exp-${Date.now()}`,
        date: new Date(),
        category: 'Pembelian Bahan Baku',
        description: `Pembelian awal: ${data.initial_purchase_quantity} ${data.purchase_unit} ${data.name}`,
        amount: data.total_purchase_price,
        branch_id: activeBranch.id,
        tenant_id: 'tenant-1' // Placeholder
    };
    console.log("Creating expense from new ingredient:", newExpense);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Ingredient Added",
      description: `${data.name} has been added and the expense has been recorded.`,
    });
    setIsSubmitting(false);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Ingredient
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a New Ingredient</DialogTitle>
          <DialogDescription>
            Fill out the form below to add a new ingredient to your inventory.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ingredient Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Biji Kopi Arabika" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                      <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                      {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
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
                name="usage_unit"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Usage Unit</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a unit"/>
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="gram">gram</SelectItem>
                            <SelectItem value="ml">ml</SelectItem>
                            <SelectItem value="pcs">pcs</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="liter">liter</SelectItem>
                        </SelectContent>
                    </Select>
                     <FormDescription>Unit used in recipes (e.g., gram, ml).</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="purchase_unit"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Purchase Unit</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g. dus, box, kg" {...field} />
                    </FormControl>
                     <FormDescription>Unit used for buying.</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                control={form.control}
                name="conversion_factor"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Conversion</FormLabel>
                    <FormControl>
                        <Input type="number" placeholder="e.g. 1000" {...field} />
                    </FormControl>
                    <FormDescription>How many usage units in 1 purchase unit.</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="initial_purchase_quantity"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Initial Purchase Qty</FormLabel>
                        <FormControl>
                            <Input type="number" placeholder="e.g. 1" {...field} />
                        </FormControl>
                        <FormDescription>Qty in purchase units.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="total_purchase_price"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Total Purchase Price (Rp)</FormLabel>
                        <FormControl>
                            <Input type="number" placeholder="e.g. 200000" {...field} />
                        </FormControl>
                        <FormDescription>Total price for this purchase.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>


            <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Adding..." : "Add & Record Expense"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
