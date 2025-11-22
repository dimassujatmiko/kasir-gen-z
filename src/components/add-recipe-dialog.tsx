
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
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
import { PlusCircle, Trash2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Ingredient, Recipe } from "@/lib/types";

// Mock data is removed, we'll use empty arrays as placeholders
const mockIngredients: Ingredient[] = [];
const mockRecipes: Recipe[] = [];

const recipeSchema = z.object({
  name: z.string().min(1, "Recipe name is required"),
  ingredients: z.array(z.object({
    ingredientId: z.string().min(1, "Please select an ingredient."),
    quantity: z.coerce.number().positive("Quantity must be a positive number."),
  })).min(1, "A recipe must have at least one ingredient."),
});

type RecipeFormValues = z.infer<typeof recipeSchema>;

interface AddRecipeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AddRecipeDialog({ open, onOpenChange }: AddRecipeDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      name: "",
      ingredients: [{ ingredientId: "", quantity: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "ingredients",
  });

  const onSubmit = (data: RecipeFormValues) => {
    setIsSubmitting(true);
    
    const newRecipe = {
        id: `recipe-${Date.now()}`,
        ...data,
        tenant_id: 'tenant-1' // This should come from user session
    };

    // mockRecipes.push(newRecipe);
    console.log("New recipe added:", newRecipe);

    toast({
      title: "Recipe Created",
      description: `The recipe "${data.name}" has been successfully created.`,
    });

    setTimeout(() => {
        setIsSubmitting(false);
        onOpenChange(false);
        form.reset();
    }, 1000);
  };
  
  const getIngredientUnit = (id: string) => {
    const ingredient = mockIngredients.find(ing => ing.id === id);
    return ingredient?.usage_unit || "";
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
            <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Recipe
            </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
            <DialogTitle>Add New Recipe</DialogTitle>
            <DialogDescription>
                Define the ingredients and quantities for a new recipe.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-2">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Recipe Name</FormLabel>
                            <FormControl>
                            <Input placeholder="e.g. Standard Latte" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <Separator />

                    <div>
                        <h3 className="text-md font-medium mb-3">Ingredients</h3>
                        <div className="space-y-4">
                        {fields.map((field, index) => (
                            <div key={field.id} className="flex items-end gap-2">
                            <FormField
                                control={form.control}
                                name={`ingredients.${index}.ingredientId`}
                                render={({ field }) => (
                                <FormItem className="flex-1">
                                    <FormLabel className="sr-only">Ingredient</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                        <SelectValue placeholder="Select an ingredient" />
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
                            <FormField
                                control={form.control}
                                name={`ingredients.${index}.quantity`}
                                render={({ field }) => (
                                <FormItem className="w-40">
                                    <FormLabel className="sr-only">Quantity</FormLabel>
                                    <div className="flex items-center gap-2">
                                    <FormControl>
                                        <Input type="number" placeholder="e.g. 18" {...field} />
                                    </FormControl>
                                    <span className="text-sm text-muted-foreground w-10 truncate">
                                        {getIngredientUnit(form.watch(`ingredients.${index}.ingredientId`))}
                                    </span>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <Button
                                type="button"
                                variant="destructive"
                                size="icon"
                                onClick={() => remove(index)}
                                disabled={fields.length <= 1}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </div>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => append({ ingredientId: "", quantity: 0 })}
                        >
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Ingredient
                        </Button>
                        </div>
                        {form.formState.errors.ingredients && (
                            <p className="text-sm font-medium text-destructive mt-2">
                                {form.formState.errors.ingredients.message}
                            </p>
                        )}
                    </div>
                     <DialogFooter className="pt-4">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Saving..." : "Save Recipe"}
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
    </Dialog>
  );
}
