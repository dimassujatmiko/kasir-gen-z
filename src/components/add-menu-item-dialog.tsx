"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import * as z from "zod";
import { PlusCircle, Trash2 } from "lucide-react";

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
import { Textarea } from "./ui/textarea";
import { mockMenuCategories, mockIngredients } from "@/lib/mock-data";
import { Separator } from "./ui/separator";

const recipeItemSchema = z.object({
    ingredientId: z.string().min(1, "Ingredient is required"),
    quantity: z.coerce.number().positive("Quantity must be positive"),
});

const addMenuItemSchema = z.object({
  name: z.string().min(1, { message: "Item name is required." }),
  description: z.string().min(1, { message: "Description is required." }),
  price: z.coerce.number().min(0, { message: "Price must be a positive number." }),
  category: z.string({
    required_error: "Please select a category.",
  }),
  image: z.any().optional(),
  recipe: z.array(recipeItemSchema).optional(),
});

type AddMenuItemFormValues = z.infer<typeof addMenuItemSchema>;

interface AddMenuItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMenuItemDialog({ open, onOpenChange }: AddMenuItemDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<AddMenuItemFormValues>({
    resolver: zodResolver(addMenuItemSchema),
    defaultValues: {
      recipe: [],
    }
  });
  
  const { register, control, watch } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "recipe",
  });

  const recipeValues = watch("recipe");

  const onSubmit = async (data: AddMenuItemFormValues) => {
    setIsSubmitting(true);
    // In a real app, you would save this to your database.
    console.log("Adding menu item:", data);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Menu Item Added",
      description: `${data.name} has been added to the menu.`,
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
          Add Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a new menu item</DialogTitle>
          <DialogDescription>
            Enter the details for the new item to add it to your menu.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Iced Latte" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Describe the menu item" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormItem>
                <FormLabel>Item Image</FormLabel>
                <FormControl>
                    <Input type="file" {...register("image")} />
                </FormControl>
                <FormMessage />
            </FormItem>
             <FormField
              control={control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g. 25000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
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
                      {mockMenuCategories.map((cat) => (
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

            <Separator />

            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div>
                        <FormLabel>Recipe</FormLabel>
                        <FormDescription className="text-xs">Define the ingredients needed for one serving.</FormDescription>
                    </div>
                     <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => append({ ingredientId: "", quantity: 0 })}
                    >
                        <PlusCircle className="mr-2 h-4 w-4"/>
                        Add Ingredient
                    </Button>
                </div>

                {fields.map((field, index) => {
                    const selectedIngredientId = recipeValues?.[index]?.ingredientId;
                    const selectedIngredient = mockIngredients.find(ing => ing.id === selectedIngredientId);
                    return (
                        <div key={field.id} className="grid grid-cols-[1fr_auto_auto] items-start gap-2">
                             <FormField
                                control={control}
                                name={`recipe.${index}.ingredientId`}
                                render={({ field }) => (
                                    <FormItem>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select ingredient" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        {mockIngredients.map((ing) => (
                                            <SelectItem key={ing.id} value={ing.id}>
                                            {ing.name}
                                            </SelectItem>
                                        ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <div className="flex items-center gap-2">
                                <FormField
                                    control={control}
                                    name={`recipe.${index}.quantity`}
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormControl>
                                            <Input type="number" placeholder="Qty" className="w-20" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {selectedIngredient && <span className="text-sm text-muted-foreground">{selectedIngredient.usage_unit}</span>}
                            </div>
                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                        </div>
                    )
                })}

                 {fields.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No ingredients in recipe. Add some to track stock usage automatically.</p>
                )}
            </div>

             <DialogFooter className="pt-8">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Adding..." : "Add Menu Item"}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
