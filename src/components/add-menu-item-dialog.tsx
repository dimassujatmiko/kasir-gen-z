
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "./ui/textarea";
import { MenuCategory, Recipe } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";

const addMenuItemSchema = z.object({
  name: z.string().min(1, { message: "Item name is required." }),
  description: z.string().min(1, { message: "Description is required." }),
  price: z.coerce.number().min(0, { message: "Price must be a positive number." }),
  category: z.string({
    required_error: "Please select a category.",
  }),
  image: z.any().optional(), // We are not handling file uploads yet
  recipeId: z.string().optional(),
});

type AddMenuItemFormValues = z.infer<typeof addMenuItemSchema>;

interface AddMenuItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: MenuCategory[];
}

export function AddMenuItemDialog({ open, onOpenChange, categories }: AddMenuItemDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [recipes, setRecipes] = React.useState<Recipe[]>([]);
  
  const form = useForm<AddMenuItemFormValues>({
    resolver: zodResolver(addMenuItemSchema),
    defaultValues: {}
  });
  
  const { register, control, reset } = form;

  const onSubmit = async (data: AddMenuItemFormValues) => {
    if (!user?.tenant_id) { // <-- GUARD CLAUSE
      toast({ variant: "destructive", title: "Error", description: "User not authenticated or tenant ID is missing."});
      return;
    }
    setIsSubmitting(true);
    
    try {
      await addDoc(collection(db, "menuItems"), {
        tenant_id: user.tenant_id,
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        recipeId: data.recipeId || null,
        // Placeholder for image. In a real app, you'd upload the image and get a URL.
        imageUrl: `https://picsum.photos/seed/${data.name.replace(/\s/g, '')}/600/400`,
        imageHint: data.name.toLowerCase().split(' ').slice(0,2).join(' '),
        createdAt: serverTimestamp(),
      });

      toast({
        title: "Menu Item Added",
        description: `${data.name} has been added to the menu.`,
      });
      onOpenChange(false);
      reset();
    } catch (error) {
      console.error("Error adding menu item: ", error);
      toast({ variant: "destructive", title: "Error", description: "Could not add menu item." });
    } finally {
      setIsSubmitting(false);
    }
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
                <FormLabel>Item Image (coming soon)</FormLabel>
                <FormControl>
                    <Input type="file" {...register("image")} disabled />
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
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={categories.length === 0}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={categories.length === 0 ? "Please add a category first" : "Select a category"} />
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
              control={control}
              name="recipeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Recipe (optional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={recipes.length === 0}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a recipe (optional)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">No Recipe (don't track stock)</SelectItem>
                      {recipes.map((recipe) => (
                        <SelectItem key={recipe.id} value={recipe.id}>
                          {recipe.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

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
