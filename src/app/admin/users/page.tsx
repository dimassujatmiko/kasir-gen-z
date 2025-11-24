
'use client';

import React, { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFirestore, useUser } from "@/firebase";
import { collection, onSnapshot, doc } from "firebase/firestore";
import type { User } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

const getInitials = (name: string | null | undefined) => {
  if (!name) return "";
  const names = name.split(" ");
  if (names.length > 1) {
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

export default function AdminUsersPage() {
    const { user: superAdminUser } = useUser();
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const db = useFirestore();
    const { toast } = useToast();
    const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

    useEffect(() => {
        if (!db) return;
        setIsLoading(true);
        
        const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
            const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
            setUsers(usersData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching users:", error);
            setIsLoading(false);
        });

        return () => {
            unsubUsers();
        };
    }, [db]);

    const handleDelete = async () => {
        if (!deleteTarget || !superAdminUser) return;
        
        try {
            const idToken = await superAdminUser.getIdToken(true); // Force refresh token
            const response = await fetch('/api/admin/delete-user', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({ uid: deleteTarget.id }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Gagal menghapus pengguna.");
            }

            toast({
                title: "Pengguna Dihapus",
                description: `Pengguna ${deleteTarget.name} telah berhasil dihapus.`,
            });

        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Gagal Menghapus",
                description: error.message,
            });
        } finally {
            setDeleteTarget(null);
        }
    };


  return (
    <>
    <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus akun untuk ${deleteTarget?.name} (${deleteTarget?.email}) secara permanen. Tindakan ini tidak bisa dibatalkan.`}
    />
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Manajemen Pengguna
        </h1>
        <p className="text-muted-foreground">
          Lihat semua pengguna yang terdaftar di seluruh tenant.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Semua Pengguna</CardTitle>
          <CardDescription>
            Daftar semua pengguna di platform Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pengguna</TableHead>
                <TableHead>Tenant ID</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead><span className="sr-only">Aksi</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                    <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                            Memuat data pengguna...
                        </TableCell>
                    </TableRow>
                ) : users.length > 0 ? (
                    users.map(user => (
                        <TableRow key={user.id}>
                            <TableCell className="font-medium">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                      <AvatarImage src={user.avatarUrl} alt={user.name} />
                                      <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-medium">{user.name || 'N/A'}</p>
                                        <p className="text-xs text-muted-foreground">{user.email}</p>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>{user.tenant_id || 'N/A'}</TableCell>
                            <TableCell><Badge className="capitalize">{user.role}</Badge></TableCell>
                             <TableCell className="text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button aria-haspopup="true" size="icon" variant="ghost" disabled={user.id === superAdminUser?.uid}>
                                        <MoreHorizontal className="h-4 w-4" />
                                        <span className="sr-only">Buka menu</span>
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                                        <DropdownMenuItem 
                                            className="text-destructive focus:text-destructive"
                                            onSelect={() => setDeleteTarget(user)}
                                        >
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            <span>Hapus Pengguna</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem disabled>Lihat Detail</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                    ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                            Tidak ada data pengguna untuk ditampilkan.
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
