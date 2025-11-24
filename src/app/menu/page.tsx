
"use client";

import Image from "next/image";
import { Edit, PlusCircle, Tags, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import React from "react";
import { AddMenuItemDialog } from "@/app/add-menu-item-dialog";
import { formatCurrency } from "@/lib/utils";
import { ManageCategoriesDialog } from "@/app/manage-categories-dialog";
import { MenuItem, MenuCategory, Recipe, UserData, Tenant } from "@/lib/types";
import { collection, query, where, getDocs, doc, deleteDoc, getDoc, updateDoc, increment, onSnapshot } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";
import { EditMenuItemDialog } from "@/app/edit-menu-item-dialog";
import { Separator } from "@/components/ui/separator";

export default function MenuPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);
  const [isCategoriesDialogOpen, setCategoriesDialogOpen] = React.useState(false);
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [categories, setCategories] = React.useState<MenuCategory[]>([]);
  const [recipes, setRecipes] = React.useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<MenuItem | null>(null);
  const [editTarget, setEditTarget] = React.useState<MenuItem | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [tenantId, setTenantId] = React.useState<string | null>(null);

  const invalidateCache = async (tenantId: string) => {
    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        menuVersion: increment(1)
      });
      toast({
        title: "Cache Menu Diperbarui",
        description: "Data menu akan segera diperbarui di semua perangkat kasir.",
      });
    } catch (error) {
      console.error("Failed to increment menu version:", error);
    }
  };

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
  
  const fetchData = React.useCallback(() => {
    if (!tenantId) {
        if (user) setIsLoading(true);
        else setIsLoading(false);
        return;
    };
    
    setIsLoading(true);
    
    const menuQuery = query(collection(db, "menuItems"), where("tenant_id", "==", tenantId));
    const catQuery = query(collection(db, "menuCategories"), where("tenant_id", "==", tenantId));
    const recipesQuery = query(collection(db, "recipes"), where("tenant_id", "==", tenantId));

    const unsubMenu = onSnapshot(menuQuery, (snapshot) => {
        setMenuItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuItem)));
        setIsLoading(false);
    }, (error) => {
        console.error("Error fetching menu items:", error);
        toast({ variant: "destructive", title: "Gagal memuat item menu." });
        setIsLoading(false);
    });

    const unsubCat = onSnapshot(catQuery, (snapshot) => {
        setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuCategory)));
    }, (error) => {
        console.error("Error fetching categories:", error);
        toast({ variant: "destructive", title: "Gagal memuat kategori." });
    });

    const unsubRecipes = onSnapshot(recipesQuery, (snapshot) => {
        setRecipes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Recipe)));
    }, (error) => {
        console.error("Error fetching recipes:", error);
        toast({ variant: "destructive", title: "Gagal memuat resep." });
    });

    return () => {
        unsubMenu();
        unsubCat();
        unsubRecipes();
    };
  }, [tenantId, db, toast, user]);

  React.useEffect(() => {
    const unsubscribe = fetchData();
    return () => {
        if (unsubscribe) {
            unsubscribe();
        }
    }
  }, [fetchData]);
  
  const filteredMenuItems = React.useMemo(() => {
    if (!selectedCategory) {
      return menuItems;
    }
    return menuItems.filter(item => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const handleDelete = async () => {
    if (!deleteTarget || !tenantId) return;
    try {
      await deleteDoc(doc(db, "menuItems", deleteTarget.id));
      await invalidateCache(tenantId);
      toast({
        title: "Item Menu Dihapus",
        description: `"${deleteTarget.name}" telah berhasil dihapus dari menu.`,
      });
      // Data will refetch via onSnapshot
    } catch (error) {
      console.error("Error deleting menu item: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: "Terjadi kesalahan saat menghapus item menu.",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleMutationSuccess = () => {
    // onSnapshot will handle refetching automatically
    // The cache is invalidated inside the dialog components.
  }

  if (isAuthLoading) {
    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <Skeleton className="h-10 w-64" />
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-40" />
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Card key={i} className="flex flex-col">
                        <CardHeader className="p-0">
                        <Skeleton className="h-48 w-full rounded-t-lg" />
                        </CardHeader>
                        <CardContent className="p-4 flex-1">
                        <Skeleton className="h-6 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-1/2 mt-1" />
                        </CardContent>
                        <CardFooter className="p-4 flex justify-between items-center">
                        <Skeleton className="h-8 w-1/3" />
                        <div className="flex gap-2">
                            <Skeleton className="h-8 w-8" />
                        </div>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
    );
  }
  
  return (
    <>
      <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus item menu "${deleteTarget?.name}" secara permanen. Tindakan ini tidak dapat dibatalkan.`}
      />
      <ManageCategoriesDialog 
        open={isCategoriesDialogOpen} 
        onOpenChange={setCategoriesDialogOpen}
        categories={categories}
      />
      <AddMenuItemDialog 
        open={isAddDialogOpen} 
        onOpenChange={setAddDialogOpen} 
        categories={categories}
        recipes={recipes}
        onSuccess={handleMutationSuccess}
      />
      <EditMenuItemDialog
        menuItem={editTarget}
        open={!!editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
        categories={categories}
        recipes={recipes}
        onSuccess={handleMutationSuccess}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Menu</h1>
            <p className="text-muted-foreground">
              Tambah, ubah, dan kelola item menu coffee shop Anda.
            </p>
          </div>
          <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCategoriesDialogOpen(true)}>
                <Tags className="mr-2 h-4 w-4" />
                Kelola Kategori
              </Button>
              <Button onClick={() => setAddDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Tambah Item
              </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
            <Button
                variant={!selectedCategory ? 'default' : 'outline'}
                onClick={() => setSelectedCategory(null)}
            >
                Semua Kategori
            </Button>
            {categories.map((category) => (
                <Button
                    key={category.id}
                    variant={selectedCategory === category.name ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(category.name)}
                >
                    {category.name}
                </Button>
            ))}
        </div>

        <div className="grid grid-cols-2 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="flex flex-col">
                  <CardHeader className="p-0">
                    <Skeleton className="h-48 w-full rounded-t-lg" />
                  </CardHeader>
                  <CardContent className="p-4 flex-1">
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/2 mt-1" />
                  </CardContent>
                  <CardFooter className="p-4 flex justify-between items-center">
                    <Skeleton className="h-8 w-1/3" />
                    <div className="flex gap-2">
                      <Skeleton className="h-8 w-8" />
                    </div>
                  </CardFooter>
                </Card>
            ))
          ) : filteredMenuItems.length > 0 ? (
            filteredMenuItems.map((item) => (
              <Card key={item.id} className="flex flex-col">
                <CardHeader className="p-0">
                  <div className="relative h-48 w-full">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover rounded-t-lg"
                      data-ai-hint={item.imageHint}
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-4 flex-1">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{item.name}</CardTitle>
                    <Badge variant="secondary">{item.category}</Badge>
                  </div>
                  <CardDescription className="mt-2">{item.description}</CardDescription>
                </CardContent>
                <Separator />
                <CardFooter className="p-4 flex justify-between items-center">
                  <p className="text-lg font-semibold">{formatCurrency(item.price)}</p>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Aksi</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                      <DropdownMenuItem onSelect={() => setEditTarget(item)}>
                        <Edit className="mr-2 h-4 w-4" />
                        <span>Ubah</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => {
                          setDeleteTarget(item);
                          setConfirmDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Hapus</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="col-span-2 md:col-span-5 text-center py-10">
                <p className="text-muted-foreground">Tidak ada item menu untuk kategori yang dipilih.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

    