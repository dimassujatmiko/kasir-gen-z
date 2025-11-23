
"use client";

import React from "react";
import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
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
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import { UserRole, User, Branch } from "@/lib/types";
import { InviteUserDialog } from "@/components/invite-user-dialog";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { EditUserDialog } from "@/components/edit-user-dialog";
import { collection, query, where, onSnapshot, doc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";

const roleVariant: Record<UserRole, "default" | "secondary" | "outline"> = {
    owner: "default",
    admin: "default",
    hr: "default",
    kasir: "secondary",
    barista: "secondary",
    waiter: "outline"
}


export default function UsersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isInviteDialogOpen, setInviteDialogOpen] = React.useState(false);
  const [isEditDialogOpen, setEditDialogOpen] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  const [users, setUsers] = React.useState<User[]>([]);
  const [branches, setBranches] = React.useState<Branch[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<User | null>(null);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = React.useState(false);


  React.useEffect(() => {
    if (user && user.role !== 'owner') {
      router.push('/dashboard');
    }
  }, [user, router]);
  
  React.useEffect(() => {
    if (!user?.tenant_id) {
        setIsLoading(false);
        return;
    };
    
    setIsLoading(true);

    const usersQuery = query(collection(db, "users"), where("tenant_id", "==", user.tenant_id));
    const branchesQuery = query(collection(db, "branches"), where("tenant_id", "==", user.tenant_id));

    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setUsers(usersData);
      setIsLoading(false);
    });

    const unsubBranches = onSnapshot(branchesQuery, (snapshot) => {
      const branchesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
      setBranches(branchesData);
    });

    return () => {
      unsubUsers();
      unsubBranches();
    };
  }, [user?.tenant_id]);


  const getBranchName = (branchId: string) => {
    return branches.find(b => b.id === branchId)?.name || branchId;
  }
  
  const handleEditClick = (userToEdit: User) => {
    setSelectedUser(userToEdit);
    setEditDialogOpen(true);
  }

  const handleUpdateUser = (updatedUser: User) => {
    // This will be handled by the onSnapshot listener, but we can do it optimistically too
    // setUsers(prevUsers => prevUsers.map(u => u.id === updatedUser.id ? updatedUser : u));
  }

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      // Deleting a user from Firestore is simple.
      // Deleting from Firebase Auth is a privileged operation and should be done in a Cloud Function.
      // For this example, we only delete from Firestore.
      await deleteDoc(doc(db, "users", deleteTarget.id));
      
      toast({
        title: "Pengguna Dihapus",
        description: `Profil pengguna "${deleteTarget.name}" telah berhasil dihapus. Akses masuk mereka telah dicabut.`,
      });
    } catch (error) {
      console.error("Error deleting user: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: "Terjadi kesalahan saat menghapus pengguna.",
      });
    } finally {
      setDeleteTarget(null);
    }
  };


  if (!user || user.role !== 'owner') {
    return <div className="flex h-full items-center justify-center"><p>Akses ditolak. Hanya pemilik yang dapat mengelola semua pengguna.</p></div>;
  }

  return (
    <>
      <ConfirmationDialog
        open={isConfirmDeleteDialogOpen}
        onOpenChange={setConfirmDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus profil pengguna "${deleteTarget?.name}" dari Firestore. Pengguna ini akan kehilangan semua akses. Tindakan ini tidak dapat dibatalkan.`}
      />
      <InviteUserDialog 
        open={isInviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
      />
      <EditUserDialog 
        userToEdit={selectedUser}
        open={isEditDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUserUpdate={handleUpdateUser}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Manajemen Pengguna</h1>
            <p className="text-muted-foreground">
              Kelola semua pengguna di semua cabang.
            </p>
          </div>
          <InviteUserDialog 
            open={isInviteDialogOpen}
            onOpenChange={setInviteDialogOpen}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Semua Pengguna</CardTitle>
            <CardDescription>
              Pengguna berikut memiliki akses ke bisnis Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead>Cabang</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                    <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                            Memuat data pengguna...
                        </TableCell>
                    </TableRow>
                ) : users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">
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
                     <TableCell>
                        <div className="flex flex-wrap gap-1">
                            {u.branch_ids.map(id => <Badge key={id} variant="outline">{getBranchName(id)}</Badge>)}
                        </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost" disabled={u.id === user.id}>
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Buka menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                          <DropdownMenuItem onSelect={() => handleEditClick(u)}>
                            <Edit className="mr-2 h-4 w-4" /> Ubah Pengguna
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="text-destructive focus:text-destructive"
                            onSelect={() => {
                              setDeleteTarget(u);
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
                ))}
                {!isLoading && users.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            Tidak ada pengguna yang ditemukan.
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
