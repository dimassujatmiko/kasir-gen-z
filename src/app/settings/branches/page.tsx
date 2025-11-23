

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
import { useRouter } from "next/navigation";
import { AddBranchDialog } from "@/app/add-branch-dialog";
import type { Branch } from "@/lib/types";
import { useBranch } from "@/hooks/use-branch";
import { EditBranchDialog } from "@/app/edit-branch-dialog";
import { useUser } from "@/firebase";

export default function BranchesPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isAddBranchDialogOpen, setAddBranchDialogOpen] = React.useState(false);
  const [isEditBranchDialogOpen, setEditBranchDialogOpen] = React.useState(false);
  const [selectedBranch, setSelectedBranch] = React.useState<Branch | null>(null);
  const { availableBranches, refreshBranches } = useBranch();

  React.useEffect(() => {
    // if (user && user.role !== 'owner') {
    //   router.push('/dashboard');
    // }
  }, [user, router]);

  // if (!user || user.role !== 'owner') {
  //   return <div className="flex h-full items-center justify-center"><p>Akses ditolak. Hanya pemilik yang dapat mengelola cabang.</p></div>;
  // }
  if (!user) {
    return <div className="flex h-full items-center justify-center"><p>Akses ditolak. Hanya pemilik yang dapat mengelola cabang.</p></div>;
  }

  const handleSuccess = () => {
    // BranchProvider will handle refetching automatically due to auth user change,
    // or we can explicitly call a refresh function if implemented.
    if (refreshBranches) {
        refreshBranches();
    }
  }

  const handleEditClick = (branch: Branch) => {
    setSelectedBranch(branch);
    setEditBranchDialogOpen(true);
  }

  return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
              Kelola Cabang
            </h1>
            <p className="text-muted-foreground">
              Tambah, lihat, atau ubah cabang bisnis Anda.
            </p>
          </div>
          <AddBranchDialog 
            open={isAddBranchDialogOpen} 
            onOpenChange={setAddBranchDialogOpen}
            onSuccess={handleSuccess}
          />
        </div>

        <EditBranchDialog
          branch={selectedBranch}
          open={isEditBranchDialogOpen}
          onOpenChange={setEditBranchDialogOpen}
          onSuccess={handleSuccess}
        />

        <Card>
          <CardHeader>
            <CardTitle>Cabang Anda</CardTitle>
            <CardDescription>
              Daftar semua cabang untuk bisnis Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Cabang</TableHead>
                  <TableHead>Lokasi</TableHead>
                  <TableHead>Telepon</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {availableBranches.map((branch) => (
                  <TableRow key={branch.id}>
                    <TableCell className="font-medium">{branch.name}</TableCell>
                    <TableCell>{branch.location}</TableCell>
                    <TableCell>{branch.phone || '-'}</TableCell>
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
                          <DropdownMenuItem onSelect={() => handleEditClick(branch)}>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Ubah</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" disabled>
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Hapus</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                 {availableBranches.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            Tidak ada cabang yang ditemukan.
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
