"use client";

import React from "react";
import { PlusCircle, MoreHorizontal, Edit, Trash2, Search, PackagePlus, Tags } from "lucide-react";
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ManageIngredientCategoriesDialog } from "@/app/manage-ingredient-categories-dialog";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import type { Ingredient, StockMovement, StockMovementType, Supplier, IngredientCategory, User, Expense, UserData } from "@/lib/types";
import { RestockIngredientDialog } from "@/components/restock-ingredient-dialog";
import { AddIngredientForm } from "@/app/add-ingredient-dialog";
import { useBranch } from "@/hooks/use-branch";
import { collection, onSnapshot, query, where, deleteDoc, doc, getDocs, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";
import { EditIngredientDialog } from "@/app/edit-ingredient-dialog";

const movementTypeVariant: Record<StockMovementType, "default" | "secondary" | "destructive" | "outline"> = {
    'stock-in': "default",
    'sale': "secondary",
    'adjustment': "outline",
    'spoilage': "destructive",
};

export default function InventoryPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { activeBranch } = useBranch();
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  
  const [ingredients, setIngredients] = React.useState<Ingredient[]>([]);
  const [stockMovements, setStockMovements] = React.useState<StockMovement[]>([]);
  const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);
  const [ingredientCategories, setIngredientCategories] = React.useState<IngredientCategory[]>([]);
  const [allUsers, setAllUsers] = React.useState<User[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const [isCategoriesDialogOpen, setCategoriesDialogOpen] = React.useState(false);
  const [isAddIngredientDialogOpen, setAddIngredientDialogOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [restockIngredient, setRestockIngredient] = React.useState<Ingredient | null>(null);
  const [editIngredient, setEditIngredient] = React.useState<Ingredient | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Ingredient | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);
  const [tenantId, setTenantId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.uid && db) {
      getDoc(doc(db, "users", user.uid)).then(docSnap => {
        if (docSnap.exists()) {
          setTenantId((docSnap.data() as UserData).tenant_id);
        }
      });
    }
  }, [user, db]);

  React.useEffect(() => {
    if (!activeBranch || !tenantId) {
        if (!isAuthLoading) setIsLoading(false);
        return;
    }
    
    const fetchData = async () => {
        setIsLoading(true);
        try {
            const ingredientsQuery = query(collection(db, "ingredients"), where("branch_id", "==", activeBranch.id));
            const movementsQuery = query(collection(db, "stockMovements"), where("branch_id", "==", activeBranch.id));
            const suppliersQuery = query(collection(db, "suppliers"), where("tenant_id", "==", tenantId));
            const categoriesQuery = query(collection(db, "ingredientCategories"), where("tenant_id", "==", tenantId));
            const usersQuery = query(collection(db, "users"), where("tenant_id", "==", tenantId));

            const [
                ingredientsSnapshot,
                movementsSnapshot,
                suppliersSnapshot,
                categoriesSnapshot,
                usersSnapshot
            ] = await Promise.all([
                getDocs(ingredientsQuery),
                getDocs(movementsQuery),
                getDocs(suppliersQuery),
                getDocs(categoriesQuery),
                getDocs(usersQuery),
            ]);

            setIngredients(ingredientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ingredient)));
            const movementsData = movementsSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                  id: doc.id,
                  ...data,
                  createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
                } as StockMovement;
              });
            setStockMovements(movementsData);
            setSuppliers(suppliersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier)));
            setIngredientCategories(categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as IngredientCategory)));
            setAllUsers(usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User)));
        } catch (error) {
            console.error("Error fetching inventory data:", error);
            toast({ variant: "destructive", title: "Gagal memuat data inventaris" });
        } finally {
            setIsLoading(false);
        }
    };
    
    fetchData();

    // Still listen for real-time stock changes
    const ingredientsQuery = query(collection(db, "ingredients"), where("branch_id", "==", activeBranch.id));
    const unsubIngredients = onSnapshot(ingredientsQuery, snapshot => {
      setIngredients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ingredient)));
    });
    
    return () => {
        unsubIngredients();
    }
  }, [activeBranch, tenantId, db, toast]);
  
  const getSupplierName = (supplierId?: string) => {
    if (!supplierId) return "Tidak Diketahui";
    return suppliers.find(s => s.id === supplierId)?.name || "Tidak Diketahui";
  }

  const getIngredientName = (ingredientId: string) => {
    return ingredients.find(i => i.id === ingredientId)?.name || "Bahan Tidak Dikenal";
  }

  const getUserName = (userId: string) => {
    return allUsers.find(u => u.id === userId)?.name || "Sistem";
  }

  const filteredIngredients = React.useMemo(() => {
    return ingredients.filter(ingredient => {
      const categoryMatch = !selectedCategory || ingredient.category === selectedCategory;
      const searchMatch = ingredient.name.toLowerCase().includes(searchTerm.toLowerCase());
      return categoryMatch && searchMatch;
    });
  }, [selectedCategory, searchTerm, ingredients]);
  
  const handleRestockSuccess = (newExpense: Expense) => {
    // Listener will automatically update the state.
    console.log("Stok ulang berhasil, pengeluaran baru dibuat:", newExpense);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteDoc(doc(db, "ingredients", deleteTarget.id));
      setIngredients(prev => prev.filter(i => i.id !== deleteTarget.id));
      toast({
        title: "Bahan Baku Dihapus",
        description: `${deleteTarget.name} telah berhasil dihapus.`,
      });
    } catch (error) {
      console.error("Error deleting ingredient: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: "Terjadi kesalahan saat menghapus bahan baku.",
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
    <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus bahan baku "${deleteTarget?.name}" secara permanen. Tindakan ini tidak dapat dibatalkan.`}
    />
    <RestockIngredientDialog
      ingredient={restockIngredient}
      open={!!restockIngredient}
      onOpenChange={(open) => {
        if (!open) {
          setRestockIngredient(null);
        }
      }}
      onSuccess={handleRestockSuccess}
    />
    <EditIngredientDialog
      ingredient={editIngredient}
      open={!!editIngredient}
      onOpenChange={(open) => {
        if (!open) {
          setEditIngredient(null);
        }
      }}
    />
    <Dialog open={isAddIngredientDialogOpen} onOpenChange={setAddIngredientDialogOpen}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah Bahan Baku Baru</DialogTitle>
          <DialogDescription>
            Isi formulir di bawah untuk menambahkan bahan baku baru ke inventaris Anda.
          </DialogDescription>
        </DialogHeader>
        <AddIngredientForm onOpenChange={setAddIngredientDialogOpen} />
      </DialogContent>
    </Dialog>
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Inventaris
          </h1>
          <p className="text-muted-foreground">
            Kelola stok bahan baku untuk {activeBranch?.name}.
          </p>
        </div>
        <div className="flex gap-2">
            <ManageIngredientCategoriesDialog open={isCategoriesDialogOpen} onOpenChange={setCategoriesDialogOpen}>
                <Button variant="outline">
                    <Tags className="mr-2 h-4 w-4" />
                    Kelola Kategori
                </Button>
            </ManageIngredientCategoriesDialog>
          <Button onClick={() => setAddIngredientDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Tambah Bahan
          </Button>
        </div>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
            <TabsTrigger value="stock">Stok Bahan</TabsTrigger>
            <TabsTrigger value="history">Riwayat Stok</TabsTrigger>
        </TabsList>
        <TabsContent value="stock" className="space-y-4">
            <div className="flex gap-4 pt-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        placeholder="Cari bahan baku..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button
                    variant={!selectedCategory ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(null)}
                >
                    Semua Kategori
                </Button>
                {ingredientCategories.map((category) => (
                    <Button
                        key={category.id}
                        variant={selectedCategory === category.name ? 'default' : 'outline'}
                        onClick={() => setSelectedCategory(category.name)}
                    >
                        {category.name}
                    </Button>
                ))}
            </div>

            <Card>
                <CardHeader>
                <CardTitle>Stok Bahan Baku</CardTitle>
                <CardDescription>
                    Daftar semua bahan baku di {activeBranch?.name}.
                </CardDescription>
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Bahan Baku</TableHead>
                        <TableHead>Stok</TableHead>
                        <TableHead>Harga Pokok / Unit</TableHead>
                        <TableHead>Harga Beli Terakhir</TableHead>
                        <TableHead>Pemasok</TableHead>
                        <TableHead>
                        <span className="sr-only">Aksi</span>
                        </TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">
                                Memuat data bahan baku...
                            </TableCell>
                        </TableRow>
                    ) : filteredIngredients.map((ingredient) => {
                        const isLowStock = ingredient.stock <= ingredient.min_stock_alert;
                        return (
                        <TableRow key={ingredient.id}>
                            <TableCell>
                            <div className="font-medium">{ingredient.name}</div>
                            <div className="text-sm text-muted-foreground">{ingredient.category}</div>
                            </TableCell>
                            <TableCell>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium">{ingredient.stock} {ingredient.usage_unit}</span>
                                        {isLowStock && <Badge variant="destructive">Hampir Habis</Badge>}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Min: {ingredient.min_stock_alert} {ingredient.usage_unit}</div>
                                </div>
                            </TableCell>
                            <TableCell>
                            {ingredient.cost_per_unit ? (
                                <div>
                                    <div>{formatCurrency(ingredient.cost_per_unit)}</div>
                                    <div className="text-sm text-muted-foreground">/ {ingredient.usage_unit}</div>
                                </div>
                            ) : (
                                '-'
                            )}
                            </TableCell>
                            <TableCell>
                            {ingredient.last_purchase_price ? (
                                <div>
                                    <div>{formatCurrency(ingredient.last_purchase_price)}</div>
                                    {ingredient.purchase_unit && <div className="text-sm text-muted-foreground">/ {ingredient.purchase_unit}</div>}
                                </div>
                            ) : '-'}
                            </TableCell>
                            <TableCell>{getSupplierName(ingredient.supplierId)}</TableCell>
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
                                <DropdownMenuItem onSelect={() => setRestockIngredient(ingredient)}>
                                    <PackagePlus className="mr-2 h-4 w-4" />
                                    <span>Stok Ulang</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setEditIngredient(ingredient)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    <span>Ubah</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                    className="text-destructive focus:text-destructive"
                                    onSelect={() => {
                                        setDeleteTarget(ingredient);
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
                        );
                    })}
                    {!isLoading && filteredIngredients.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center h-24">
                                Tidak ada bahan baku untuk cabang ini.
                            </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="history">
            <Card>
                <CardHeader>
                    <CardTitle>Riwayat Pergerakan Stok</CardTitle>
                    <CardDescription>
                        Catatan semua penyesuaian, pembelian, dan penggunaan stok untuk {activeBranch?.name}.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Tanggal</TableHead>
                            <TableHead>Bahan Baku</TableHead>
                            <TableHead>Tipe</TableHead>
                            <TableHead>Jumlah</TableHead>
                            <TableHead>Pengguna</TableHead>
                            <TableHead>Catatan</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                       {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    Memuat riwayat stok...
                                </TableCell>
                            </TableRow>
                        ) : stockMovements.map((movement) => (
                            <TableRow key={movement.id}>
                                <TableCell>{movement.createdAt.toLocaleString()}</TableCell>
                                <TableCell className="font-medium">{getIngredientName(movement.ingredientId)}</TableCell>
                                <TableCell>
                                    <Badge variant={movementTypeVariant[movement.type]} className="capitalize">
                                        {movement.type.replace('-', ' ')}
                                    </Badge>
                                </TableCell>
                                <TableCell className={movement.quantity > 0 ? "text-green-500 dark:text-green-400" : "text-destructive"}>
                                    {movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}
                                </TableCell>
                                <TableCell>{getUserName(movement.userId)}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">{movement.notes || (movement.orderId ? `Pesanan: ${movement.orderId.split('-')[0]}`: '-')}</TableCell>
                            </TableRow>
                        ))}
                         {!isLoading && stockMovements.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center h-24">
                                    Tidak ada pergerakan stok untuk cabang ini.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
    </>
  );
}
