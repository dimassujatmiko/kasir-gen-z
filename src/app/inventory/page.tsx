"use client";

import React from "react";
import { PlusCircle, MoreHorizontal, Edit, Trash2 } from "lucide-react";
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
import { mockIngredients, mockSuppliers } from "@/lib/mock-data";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ManageIngredientCategoriesDialog } from "@/components/manage-ingredient-categories-dialog";

export default function InventoryPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isCategoriesDialogOpen, setCategoriesDialogOpen] = React.useState(false);

  React.useEffect(() => {
    if (user && user.role !== 'owner' && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);
  
  const getSupplierName = (supplierId: string) => {
    return mockSuppliers.find(s => s.id === supplierId)?.name || "Unknown";
  }

  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return <div className="flex h-full items-center justify-center"><p>Access Denied</p></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Inventory
          </h1>
          <p className="text-muted-foreground">
            Manage your ingredient stock and suppliers.
          </p>
        </div>
        <div className="flex gap-2">
          <ManageIngredientCategoriesDialog open={isCategoriesDialogOpen} onOpenChange={setCategoriesDialogOpen} />
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Ingredient
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ingredient Stock</CardTitle>
          <CardDescription>
            A list of all ingredients in your branch.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ingredient</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Current Stock</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockIngredients.map((ingredient) => {
                const isLowStock = ingredient.stock <= ingredient.reorderLevel;
                return (
                  <TableRow key={ingredient.id}>
                    <TableCell className="font-medium">{ingredient.name}</TableCell>
                    <TableCell>{ingredient.category}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{ingredient.stock}</span>
                        {isLowStock && <Badge variant="destructive">Low Stock</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>{ingredient.unit}</TableCell>
                    <TableCell>{getSupplierName(ingredient.supplierId)}</TableCell>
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
                          <DropdownMenuItem>
                              <span>Restock</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
