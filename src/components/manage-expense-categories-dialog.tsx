
"use client";

import React from "react";
import { PlusCircle, MoreHorizontal, Edit, Trash2, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { ExpenseCategory } from "@/lib/types";
import { AddExpenseCategoryDialog } from "./add-expense-category-dialog";

// Mock data will be replaced by data from Firebase
const mockExpenseCategories: ExpenseCategory[] = [
    { id: 'ec-1', name: 'Gaji', tenant_id: 'tenant-1' },
    { id: 'ec-2', name: 'Sewa', tenant_id: 'tenant-1' },
    { id: 'ec-3', name: 'Listrik & Air', tenant_id: 'tenant-1' },
    { id: 'ec-4', name: 'Pemasaran', tenant_id: 'tenant-1' },
    { id: 'ec-5', name: 'Bahan Habis Pakai', tenant_id: 'tenant-1' },
    { id: 'ec-6', name: 'Pembelian Bahan Baku', tenant_id: 'tenant-1' },
];

interface ManageExpenseCategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children?: React.ReactNode;
}

export function ManageExpenseCategoriesDialog({ open, onOpenChange, children }: ManageExpenseCategoriesDialogProps) {
    const [categories, setCategories] = React.useState<ExpenseCategory[]>(mockExpenseCategories);
    const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);

    const handleAddCategory = (newCategory: ExpenseCategory) => {
        setCategories(prev => [...prev, newCategory]);
    }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        {children ? (
            <DialogTrigger asChild>{children}</DialogTrigger>
        ) : (
            <DialogTrigger asChild>
                <Button variant="outline">
                    <Tags className="mr-2 h-4 w-4" />
                    Manage Categories
                </Button>
            </DialogTrigger>
        )}
        <DialogContent className="sm:max-w-lg">
            <DialogHeader>
                <DialogTitle>Manage Expense Categories</DialogTitle>
                <DialogDescription>
                    Create and manage the categories for your operational expenses.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="flex justify-end">
                    <AddExpenseCategoryDialog 
                        open={isAddDialogOpen} 
                        onOpenChange={setAddDialogOpen} 
                        onSuccess={handleAddCategory}
                    />
                </div>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Category Name</TableHead>
                            <TableHead>
                            <span className="sr-only">Actions</span>
                            </TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {categories.map((category) => (
                            <TableRow key={category.id}>
                            <TableCell className="font-medium">{category.name}</TableCell>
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
                         {categories.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={2} className="text-center h-24">
                                    No categories found.
                                </TableCell>
                            </TableRow>
                         )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </DialogContent>
    </Dialog>
  );
}
