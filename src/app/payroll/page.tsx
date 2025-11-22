
"use client";

import React from "react";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { Badge } from "@/components/ui/badge";
import { User, UserRole, Expense } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Wallet } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useBranch } from "@/contexts/branch-context";
import { SetSalaryDialog } from "@/components/set-salary-dialog";

// This is a placeholder for the actual user data that will come from Firebase.
const mockUsers: User[] = [
    { id: 'user-1', name: 'Alex Doe', email: 'owner@coffeeshop.com', role: 'owner', tenant_id: 'tenant-1', branch_ids: ['branch-1', 'branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar1/100/100', salary: 10000000 },
    { id: 'user-2', name: 'Brenda Smith', email: 'admin@coffeeshop.com', role: 'admin', tenant_id: 'tenant-1', branch_ids: ['branch-1'], avatarUrl: 'https://picsum.photos/seed/avatar2/100/100', salary: 7000000 },
    { id: 'user-3', name: 'Charlie Brown', email: 'kasir.jakarta@coffeeshop.com', role: 'kasir', tenant_id: 'tenant-1', branch_ids: ['branch-1'], avatarUrl: 'https://picsum.photos/seed/avatar3/100/100', salary: 4500000 },
    { id: 'user-4', name: 'Diana Prince', email: 'barista.bandung@coffeeshop.com', role: 'barista', tenant_id: 'tenant-1', branch_ids: ['branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar4/100/100', salary: 4200000 },
];


const roleVariant: Record<UserRole, "default" | "secondary" | "outline"> = {
    owner: "default",
    admin: "default",
    hr: "default",
    kasir: "secondary",
    barista: "secondary",
    waiter: "outline"
}


export default function PayrollPage() {
    const { user } = useAuth();
    const { activeBranch } = useBranch();
    const router = useRouter();
    const { toast } = useToast();
    const [users, setUsers] = React.useState<User[]>(mockUsers);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [selectedUser, setSelectedUser] = React.useState<User | null>(null);

    React.useEffect(() => {
        if (user && !['owner', 'admin', 'hr'].includes(user.role)) {
          router.push('/dashboard');
        }
    }, [user, router]);
    
    const branchUsers = React.useMemo(() => {
        if (!activeBranch) return [];
        return users.filter(u => u.branch_ids.includes(activeBranch.id));
    }, [users, activeBranch]);

    const totalSalary = React.useMemo(() => {
        return branchUsers.reduce((acc, u) => acc + (u.salary || 0), 0);
    }, [branchUsers]);
    
    const handleSetSalarySuccess = (updatedUser: User, newSalary: number) => {
        setUsers(currentUsers =>
            currentUsers.map(u => u.id === updatedUser.id ? { ...u, salary: newSalary } : u)
        );
        setSelectedUser(null);
    };


    const handleRunPayroll = async () => {
        if (!user || !activeBranch) {
            toast({ variant: "destructive", title: "Error", description: "You must be logged in and have an active branch." });
            return;
        }
        setIsSubmitting(true);
        const month = new Date().toLocaleString('default', { month: 'long' });
        const year = new Date().getFullYear();

        const newExpense: Omit<Expense, 'id' | 'tenant_id'> = {
            date: new Date(),
            category: 'Gaji',
            description: `Gaji Karyawan ${activeBranch.name} - ${month} ${year}`,
            amount: totalSalary,
            branch_id: activeBranch.id,
        };

        // In a real app, you would save this to your database
        console.log("Running payroll, creating expense:", newExpense);

        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1500));

        toast({
            title: "Payroll Run Successfully",
            description: `An expense of ${formatCurrency(totalSalary)} for salaries has been recorded.`,
        });

        setIsSubmitting(false);
    }

    if (!user || !['owner', 'admin', 'hr'].includes(user.role)) {
        return <div className="flex h-full items-center justify-center"><p>Access Denied.</p></div>;
    }

  return (
    <>
      <SetSalaryDialog 
        user={selectedUser}
        open={!!selectedUser}
        onOpenChange={(open) => !open && setSelectedUser(null)}
        onSuccess={handleSetSalarySuccess}
      />
      <div className="space-y-8">
          <div className="flex items-center justify-between">
              <div>
              <h1 className="text-3xl font-bold tracking-tight font-headline">
                  Payroll
              </h1>
              <p className="text-muted-foreground">
                  Manage employee salaries for {activeBranch?.name}.
              </p>
              </div>
          </div>

          <Card>
              <CardHeader>
              <CardTitle>Employee Salaries</CardTitle>
              <CardDescription>
                  A list of all employees in this branch and their monthly salaries.
              </CardDescription>
              </CardHeader>
              <CardContent>
              <Table>
                  <TableHeader>
                  <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Salary</TableHead>
                      <TableHead>
                      <span className="sr-only">Actions</span>
                      </TableHead>
                  </TableRow>
                  </TableHeader>
                  <TableBody>
                  {branchUsers.map((u) => (
                      <TableRow key={u.id}>
                      <TableCell>
                          <div className="flex items-center gap-3">
                              <Image
                                  src={u.avatarUrl}
                                  alt={u.name}
                                  width={40}
                                  height={40}
                                  className="rounded-full"
                                  data-ai-hint="person portrait"
                              />
                              <div>
                                  <p className="font-medium">{u.name}</p>
                                  <p className="text-sm text-muted-foreground">{u.email}</p>
                              </div>
                          </div>
                      </TableCell>
                      <TableCell>
                          <Badge variant={roleVariant[u.role]} className="capitalize">{u.role}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                          {u.salary ? formatCurrency(u.salary) : <span className="text-muted-foreground">Not set</span>}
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
                              <DropdownMenuItem onSelect={() => setSelectedUser(u)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Set Salary</span>
                              </DropdownMenuItem>
                          </DropdownMenuContent>
                          </DropdownMenu>
                      </TableCell>
                      </TableRow>
                  ))}
                  {branchUsers.length === 0 && (
                      <TableRow>
                          <TableCell colSpan={4} className="h-24 text-center">
                              No users found for this branch.
                          </TableCell>
                      </TableRow>
                  )}
                  </TableBody>
              </Table>
              </CardContent>
              <CardFooter className="flex flex-col items-end gap-4 border-t px-6 py-4">
                  <div className="text-right">
                      <p className="text-muted-foreground">Total Monthly Salary for {activeBranch?.name}</p>
                      <p className="text-2xl font-bold">{formatCurrency(totalSalary)}</p>
                  </div>
                  <Button size="lg" onClick={handleRunPayroll} disabled={isSubmitting || totalSalary === 0}>
                      <Wallet className="mr-2 h-5 w-5" />
                      {isSubmitting ? 'Processing...' : `Run Payroll for this Month`}
                  </Button>
                  <p className="text-xs text-muted-foreground text-right max-w-sm">This will record an expense of {formatCurrency(totalSalary)} in your financial reports for the current month.</p>
              </CardFooter>
          </Card>
      </div>
    </>
  );
}
