"use client";

import React from "react";
import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { AddRecipeDialog } from "@/components/add-recipe-dialog";
import type { Recipe, Ingredient } from "@/lib/types";

// Mock data is removed, we'll use empty arrays as placeholders
const mockRecipes: Recipe[] = [];
const mockIngredients: Ingredient[] = [];

export default function RecipesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isAddRecipeDialogOpen, setAddRecipeDialogOpen] = React.useState(false);

  React.useEffect(() => {
    if (user && user.role !== 'owner' && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);
  
  const getIngredientName = (ingredientId: string) => {
    return mockIngredients.find(i => i.id === ingredientId)?.name || "Unknown Ingredient";
  }

  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return <div className="flex h-full items-center justify-center"><p>Access Denied</p></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Recipes
          </h1>
          <p className="text-muted-foreground">
            Manage the recipes for your menu items.
          </p>
        </div>
        <AddRecipeDialog open={isAddRecipeDialogOpen} onOpenChange={setAddRecipeDialogOpen} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Recipes</CardTitle>
          <CardDescription>
            A list of all recipes used in your menu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recipe Name</TableHead>
                <TableHead>Ingredients</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockRecipes.map((recipe) => (
                <TableRow key={recipe.id}>
                  <TableCell className="font-medium">{recipe.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                        {recipe.ingredients.map(ing => (
                            <Badge variant="outline" key={ing.ingredientId}>
                                {getIngredientName(ing.ingredientId)} ({ing.quantity})
                            </Badge>
                        ))}
                         {recipe.ingredients.length === 0 && (
                            <span className="text-xs text-muted-foreground">No ingredients</span>
                        )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button aria-haspopup="true" size="icon" variant="ghost">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem>
                            <Edit className="mr-2 h-4 w-4" />
                            <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive focus:text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>Delete</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
               {mockRecipes.length === 0 && (
                <TableRow>
                    <TableCell colSpan={3} className="text-center h-24">
                        No recipes found.
                    </TableCell>
                </TableRow>
               )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
