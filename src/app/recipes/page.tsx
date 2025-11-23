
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
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

export default function RecipesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isAddRecipeDialogOpen, setAddRecipeDialogOpen] = React.useState(false);
  const [recipes, setRecipes] = React.useState<Recipe[]>([]);
  const [ingredients, setIngredients] = React.useState<Ingredient[]>([]);
  const [deleteTarget, setDeleteTarget] = React.useState<Recipe | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);


  React.useEffect(() => {
    if (user && user.role !== 'owner' && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);
  
  const getIngredientName = (ingredientId: string) => {
    return ingredients.find(i => i.id === ingredientId)?.name || "Bahan Tidak Dikenal";
  }

  const handleDelete = async () => {
    if (!deleteTarget) return;
    // In a real app, this would be a Firestore delete operation
    console.log("Menghapus resep:", deleteTarget.id);
    setRecipes(prev => prev.filter(r => r.id !== deleteTarget.id));
    toast({
      title: "Resep Dihapus",
      description: `Resep "${deleteTarget.name}" telah berhasil dihapus.`,
    });
    setDeleteTarget(null);
  };

  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return <div className="flex h-full items-center justify-center"><p>Akses Ditolak</p></div>;
  }

  return (
    <>
      <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus resep "${deleteTarget?.name}" secara permanen. Tindakan ini tidak dapat dibatalkan.`}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Resep
            </h1>
            <p className="text-muted-foreground">
              Kelola resep untuk item menu Anda.
            </p>
          </div>
          <AddRecipeDialog open={isAddRecipeDialogOpen} onOpenChange={setAddRecipeDialogOpen} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Resep Anda</CardTitle>
            <CardDescription>
              Daftar semua resep yang digunakan di menu Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Resep</TableHead>
                  <TableHead>Bahan-Bahan</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recipes.map((recipe) => (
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
                              <span className="text-xs text-muted-foreground">Tidak ada bahan</span>
                          )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Buka menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                          <DropdownMenuItem disabled>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Ubah</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive focus:text-destructive"
                            onSelect={() => {
                              setDeleteTarget(recipe);
                              setConfirmDeleteDialogOpen(true);
                            }}
                          >
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Hapus</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {recipes.length === 0 && (
                  <TableRow>
                      <TableCell colSpan={3} className="text-center h-24">
                          Tidak ada resep yang ditemukan.
                      </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
