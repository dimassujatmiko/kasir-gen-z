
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
import { mockBranches, mockUsers } from "@/lib/mock-data";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { AddBranchDialog } from "@/components/add-branch-dialog";
import type { Branch } from "@/lib/types";

export default function BranchesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isAddBranchDialogOpen, setAddBranchDialogOpen] = React.useState(false);

  const tenantBranches = React.useMemo(() => {
    if (!user) return [];
    return mockBranches.filter(b => b.tenant_id === user.tenant_id);
  }, [user]);

  React.useEffect(() => {
    if (user && user.role !== 'owner') {
      router.push('/dashboard');
    }
  }, [user, router]);

  if (!user || user.role !== 'owner') {
    return <div className="flex h-full items-center justify-center"><p>Access Denied. Only owners can manage branches.</p></div>;
  }

  const handleSuccess = () => {
    // In a real app, you'd refetch the data. Here we can just force a re-render if needed,
    // but our mock data is a global object, so changes should reflect automatically.
    // For this example, a window reload will suffice to update the branch switcher.
    window.location.reload();
  }

  return (
    <>
      <AddBranchDialog 
        open={isAddBranchDialogOpen} 
        onOpenChange={setAddBranchDialogOpen}
        onSuccess={handleSuccess}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Manage Branches
            </h1>
            <p className="text-muted-foreground">
              Add, view, or edit your business branches.
            </p>
          </div>
          <AddBranchDialog 
            open={isAddBranchDialogOpen} 
            onOpenChange={setAddBranchDialogOpen}
            onSuccess={handleSuccess}
          >
            <Button>
              Add Branch
            </Button>
          </AddBranchDialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Branches</CardTitle>
            <CardDescription>
              A list of all branches for your business.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch Name</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenantBranches.map((branch) => (
                  <TableRow key={branch.id}>
                    <TableCell className="font-medium">{branch.name}</TableCell>
                    <TableCell>{branch.location}</TableCell>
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
                 {tenantBranches.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center h-24">
                            No branches found.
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
