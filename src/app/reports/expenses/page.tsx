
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
import { useBranch } from "@/hooks/use-branch";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { useFirestore } from "@/firebase";

export default function ExpensesPage() {
  const { activeBranch } = useBranch();
  const db = useFirestore();
  const [isCategoriesDialogOpen, setCategoriesDialogOpen] = React.useState(false);
  const [isAddExpenseDialogOpen, setAddExpenseDialogOpen] = React.useState(false);
  const [expenses, setExpenses] = React.useState<Expense[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);


  React.useEffect(() => {
    if (!activeBranch?.id) {
        setExpenses([]);
        setIsLoading(false);
        return;
    }

    setIsLoading(true);
    const q = query(collection(db, "expenses"), where("branch_id", "==", activeBranch.id));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetchedExpenses = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: data.date.toDate(),
            } as Expense;
        });
        setExpenses(fetchedExpenses.sort((a, b) => b.date.getTime() - a.date.getTime()));
        setIsLoading(false);
    }, (error) => {
      console.error("Error fetching expenses: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [activeBranch?.id, db]);


  const handleAddExpense = (newExpense: Expense) => {
    // Listener will automatically update the state.
    // We could add an optimistic update here if desired.
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">
            Laporan Pengeluaran
          </h1>
          <p className="text-muted-foreground">
            Lacak semua biaya operasional di luar HPP untuk {activeBranch?.name}.
          </p>
        </div>
        <div className="flex w-full sm:w-auto gap-2">
            <ManageExpenseCategoriesDialog open={isCategoriesDialogOpen} onOpenChange={setCategoriesDialogOpen}>
                <Button variant="outline" className="w-full sm:w-auto">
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
                <TableHead className="hidden sm:table-cell">Kategori</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Memuat data pengeluaran...
                  </TableCell>
                </TableRow>
              ) : expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{expense.date.toLocaleDateString()}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant="outline">{expense.category}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{expense.description}</TableCell>
                  <TableCell className="text-right">{formatCurrency(expense.amount)}</TableCell>
                </TableRow>
              ))}
              {!isLoading && expenses.length === 0 && (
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
