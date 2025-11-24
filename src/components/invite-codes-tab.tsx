
"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUser, useFirestore } from "@/firebase";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import type { InviteCode, Branch } from "@/lib/types";
import { Badge } from "./ui/badge";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { useBranch } from "@/hooks/use-branch";
import { CreateInviteCodeDialog } from "./create-invite-code-dialog";

export function InviteCodesTab() {
  const { user } = useUser();
  const db = useFirestore();
  const [inviteCodes, setInviteCodes] = React.useState<InviteCode[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isCreateDialogOpen, setCreateDialogOpen] = React.useState(false);
  const { availableBranches } = useBranch();

  React.useEffect(() => {
    if (!user || !user.tenant_id) {
        setIsLoading(false);
        return;
    }
    
    setIsLoading(true);
    const q = query(collection(db, "invites"), where("tenant_id", "==", user.tenant_id));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const codes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InviteCode));
      setInviteCodes(codes);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching invite codes:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user, db]);

  const getBranchNames = (branchIds: string[]): string => {
    return branchIds.map(id => availableBranches.find(b => b.id === id)?.name || "Unknown").join(", ");
  };

  return (
    <>
    <CreateInviteCodeDialog open={isCreateDialogOpen} onOpenChange={setCreateDialogOpen} />
    <Card>
        <CardHeader>
            <div className="flex items-center justify-between">
                <div>
                    <CardTitle className="font-headline text-2xl">Daftar Kode Undangan</CardTitle>
                    <CardDescription>
                        Buat dan kelola kode untuk pendaftaran mandiri karyawan.
                    </CardDescription>
                </div>
                <Button onClick={() => setCreateDialogOpen(true)}>Buat Kode Baru</Button>
            </div>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Kode Undangan</TableHead>
                        <TableHead>Label</TableHead>
                        <TableHead>Peran</TableHead>
                        <TableHead>Akses Cabang</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead><span className="sr-only">Aksi</span></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                     {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">
                                Memuat data kode undangan...
                            </TableCell>
                        </TableRow>
                    ) : inviteCodes.length > 0 ? (
                        inviteCodes.map((code) => (
                            <TableRow key={code.id}>
                                <TableCell className="font-mono font-medium">{code.id}</TableCell>
                                <TableCell>{code.label}</TableCell>
                                <TableCell><Badge variant="secondary" className="capitalize">{code.role}</Badge></TableCell>
                                <TableCell>{getBranchNames(code.branchIds)}</TableCell>
                                <TableCell><Badge variant={code.status === 'active' ? 'default' : 'destructive'} className="capitalize">{code.status}</Badge></TableCell>
                                <TableCell>
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button aria-haspopup="true" size="icon" variant="ghost">
                                                <MoreHorizontal className="h-4 w-4" />
                                                <span className="sr-only">Buka menu</span>
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                                            <DropdownMenuItem className="text-destructive focus:text-destructive" disabled>
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                <span>Nonaktifkan</span>
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                         <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">
                                Belum ada kode undangan yang dibuat.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </CardContent>
    </Card>
    </>
  );
}
