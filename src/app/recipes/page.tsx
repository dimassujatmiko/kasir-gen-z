
"use client";

import React from "react";
import { MoreHorizontal, Edit, Trash2, PlusCircle } from "lucide-react";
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
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { AddRecipeDialog } from "@/components/add-recipe-dialog";
import type { Recipe, Ingredient, UserData } from "@/lib/types";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";
import { collection, deleteDoc, doc, getDocs, getDoc, query, where } from "firebase/firestore";
import { useBranch } from "@/hooks/use-branch";
import { Skeleton } from "@/components/ui/skeleton";
import { EditRecipeDialog } from "@/components/edit-recipe-dialog";
import { useUser, useFirestore } from "@/firebase";

export default function RecipesPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { activeBranch } = useBranch();
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  
  const [recipes, setRecipes] = React.useState<Recipe[]>([]);
  const [ingredients, setIngredients] = React.useState<Ingredient[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const [isAddRecipeDialogOpen, setAddRecipeDialogOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<Recipe | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Recipe | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  const [tenantId, setTenantId] = React.useState<string | null>(null);


  React.useEffect(() => {
    if (user?.uid && db) {
      getDoc(doc(db, "users", user.uid)).then(docSnap => {
        if (docSnap.exists()) {
          setTenantId((docSnap.data() as UserData).tenant_id);
        } else {
            setIsLoading(false);
        }
      });
    } else if(!user) {
        setIsLoading(false);
    }
  }, [user, db]);


  React.useEffect(() => {
    if (!tenantId) {
        if (user) setIsLoading(true);
        else setIsLoading(false);
        return;
    };

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const recipesQuery = query(collection(db, "recipes"), where("tenant_id", "==", tenantId));
            const ingredientsQuery = query(collection(db, "ingredients"), where("tenant_id", "==", tenantId));

            const [recipesSnapshot, ingredientsSnapshot] = await Promise.all([
                getDocs(recipesQuery),
                getDocs(ingredientsQuery)
            ]);
            
            setRecipes(recipesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Recipe)));
            setIngredients(ingredientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ingredient)));

        } catch (error) {
            console.error("Error fetching recipes/ingredients:", error);
            toast({ variant: "destructive", title: "Gagal memuat data" });
        } finally {
            setIsLoading(false);
        }
    };
    
    fetchData();
  }, [tenantId, db, toast]);

  
  const getIngredientName = (ingredientId: string) => {
    return ingredients.find(i => i.id === ingredientId)?.name || "Bahan Tidak Dikenal";
  }

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
        await deleteDoc(doc(db, "recipes", deleteTarget.id));
        setRecipes(prev => prev.filter(r => r.id !== deleteTarget.id));
        toast({
          title: "Resep Dihapus",
          description: `Resep "${deleteTarget.name}" telah berhasil dihapus.`,
        });
    } catch (error) {
        console.error("Error deleting recipe: ", error);
        toast({
            variant: "destructive",
            title: "Gagal Menghapus",
            description: "Terjadi kesalahan saat menghapus resep. Pastikan resep ini tidak sedang digunakan oleh item menu manapun.",
        });
    } finally {
        setDeleteTarget(null);
    }
  };

  if (isAuthLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <>
      <AddRecipeDialog 
        open={isAddRecipeDialogOpen} 
        onOpenChange={setAddRecipeDialogOpen} 
      />
      <EditRecipeDialog
        recipe={editTarget}
        open={!!editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
      />
      <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus resep "${deleteTarget?.name}" secara permanen. Ini tidak dapat dibatalkan.`}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Resep
            </h1>
            <p className="text-muted-foreground">
              Kelola resep untuk item menu Anda. Resep bersifat global untuk semua cabang.
            </p>
          </div>
          <Button onClick={() => setAddRecipeDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Tambah Resep
          </Button>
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
                {isLoading ? (
                    <TableRow>
                        <TableCell colSpan={3} className="h-24 text-center">
                            Memuat data resep...
                        </TableCell>
                    </TableRow>
                ) : recipes.map((recipe) => (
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
                          <DropdownMenuItem onSelect={() => setEditTarget(recipe)}>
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
                {!isLoading && recipes.length === 0 && (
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
