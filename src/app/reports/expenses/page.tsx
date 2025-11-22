
"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Tags } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ManageExpenseCategoriesDialog } from "@/components/manage-expense-categories-dialog";
import { AddExpenseDialog } from "@/components/add-expense-dialog";
import type { Expense } from "@/lib/types";

// This is a placeholder. In a real app, this would come from a database.
const mockExpensesData: Expense[] = [
    { id: 'exp-1', date: new Date('2024-07-20'), category: 'Gaji', description: 'Gaji Karyawan Juli', amount: 15000000, tenant_id: 'tenant-1', branch_id: 'branch-1' },
    { id: 'exp-2', date: new Date('2024-07-15'), category: 'Sewa', description: 'Sewa Ruko Bulan Juli', amount: 5000000, tenant_id: 'tenant-1', branch_id: 'branch-1' },
    { id: 'exp-3', date: new Date('2024-07-10'), category: 'Listrik & Air', description: 'Tagihan PLN & PDAM', amount: 1250000, tenant_id: 'tenant-1', branch_id: 'branch-1' },
    { id: 'exp-4', date: new Date('2024-07-05'), category: 'Pemasaran', description: 'Iklan Media Sosial', amount: 750000, tenant_id: 'tenant-1', branch_id: 'branch-1' },
];

export default function ExpensesPage() {
  const [isCategoriesDialogOpen, setCategoriesDialogOpen] = React.useState(false);
  const [isAddExpenseDialogOpen, setAddExpenseDialogOpen] = React.useState(false);
  const [expenses, setExpenses] = React.useState<Expense[]>(mockExpensesData);

  const handleAddExpense = (newExpense: Expense) => {
    setExpenses(prev => [newExpense, ...prev].sort((a, b) => b.date.getTime() - a.date.getTime()));
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Laporan Pengeluaran
          </h1>
          <p className="text-muted-foreground">
            Lacak semua biaya operasional di luar HPP.
          </p>
        </div>
        <div className="flex gap-2">
            <ManageExpenseCategoriesDialog open={isCategoriesDialogOpen} onOpenChange={setCategoriesDialogOpen}>
                <Button variant="outline">
                    <Tags className="mr-2 h-4 w-4" />
                    Kelola Kategori
                </Button>
            </ManageExpenseCategoriesDialog>
            <AddExpenseDialog 
              open={isAddExpenseDialogOpen}
              onOpenChange={setAddExpenseDialogOpen}
              onSuccess={handleAddExpense}
            />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Pengeluaran</CardTitle>
          <CardDescription>
            Berikut adalah daftar pengeluaran operasional yang telah dicatat, termasuk pembelian bahan baku.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{expense.date.toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{expense.category}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{expense.description}</TableCell>
                  <TableCell className="text-right">{formatCurrency(expense.amount)}</TableCell>
                </TableRow>
              ))}
              {expenses.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Belum ada data pengeluaran.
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
