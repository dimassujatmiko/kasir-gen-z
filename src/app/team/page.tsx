
"use client";

import React from "react";
import { MoreHorizontal, Edit, Trash2, PlusCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useRouter } from "next/navigation";
import { EditUserDialog } from "@/components/edit-user-dialog";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/hooks/use-toast";
import { useBranch } from "@/hooks/use-branch";
import { InviteUserDialog } from "@/components/invite-user-dialog";

const roleVariant: Record<UserRole, "default" | "secondary" | "outline" | "destructive"> = {
    owner: "default",
    admin: "default",
    hr: "default",
    kasir: "secondary",
    barista: "secondary",
    waiter: "outline",
    superadmin: "destructive",
}

const getInitials = (name: string | null | undefined) => {
  if (!name) return "";
  const names = name.split(" ");
  if (names.length > 1) {
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};


export default function TeamPage() {
  const { user } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  const { availableBranches } = useBranch();
  const [isEditDialogOpen, setEditDialogOpen] = React.useState(false);
  const [isInviteDialogOpen, setInviteDialogOpen] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  const [users, setUsers] = React.useState<User[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<User | null>(null);
  const [tenantId, setTenantId] = React.useState<string | null>(null);


  React.useEffect(() => {
     if (user && !['owner', 'admin', 'hr'].includes(user.role)) {
       router.push('/dashboard');
     }
  }, [user, router]);
  
  React.useEffect(() => {
    if (!user) {
        setIsLoading(false);
        return;
    };
    
    const userDocRef = doc(db, "users", user.uid);
    getDoc(userDocRef).then(docSnap => {
        if(docSnap.exists()){
            const userData = docSnap.data();
            if (userData.tenant_id) {
                setTenantId(userData.tenant_id);
            } else {
                setIsLoading(false);
            }
        } else {
            setIsLoading(false);
        }
    });

  }, [user, db]);

  React.useEffect(() => {
    if (!tenantId) {
        return;
    }
    
    setIsLoading(true);

    const usersQuery = query(collection(db, "users"), where("tenant_id", "==", tenantId));
    
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setUsers(usersData);
      setIsLoading(false);
    }, (error) => {
        console.error("Error fetching users: ", error);
        setIsLoading(false);
    });

    return () => unsubUsers();
  }, [tenantId, db]);


  const getBranchName = (branchId: string) => {
    return availableBranches.find(b => b.id === branchId)?.name || branchId;
  }
  
  const handleEditClick = (userToEdit: User) => {
    setSelectedUser(userToEdit);
    setEditDialogOpen(true);
  }

  const handleUpdateUser = (updatedUser: User) => {
    // onSnapshot will handle this
  }

  const handleDelete = async () => {
    if (!deleteTarget || !user) return;

    try {
        const idToken = await user.getIdToken(true); // Force refresh token
        const response = await fetch('/api/delete-user', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({ uid: deleteTarget.id }),
        });

        const result = await response.json();

        if (response.ok) {
            toast({
                title: "Pengguna Dihapus",
                description: result.message,
            });
        } else {
            throw new Error(result.message || "Gagal menghapus pengguna.");
        }
    } catch (error: any) {
      console.error("Error deleting user: ", error);
      toast({
        variant: "destructive",
        title: "Gagal Menghapus",
        description: error.message || "Terjadi kesalahan saat menghapus pengguna.",
      });
    } finally {
      setDeleteTarget(null);
    }
  };


   if (user && !['owner', 'admin', 'hr'].includes(user.role)) {
     return <div className="flex h-full items-center justify-center"><p>Akses Ditolak.</p></div>;
   }

  return (
    <>
      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Anda Yakin?"
        description={`Tindakan ini akan menghapus akun pengguna "${deleteTarget?.name}" secara permanen. Pengguna ini akan kehilangan semua akses. Tindakan ini tidak dapat dibatalkan.`}
      />
      <EditUserDialog 
        userToEdit={selectedUser}
        open={isEditDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUserUpdate={handleUpdateUser}
      />
      <InviteUserDialog
        open={isInviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
      />
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Manajemen Tim</h1>
            <p className="text-muted-foreground">
              Undang dan kelola anggota tim untuk semua cabang Anda.
            </p>
          </div>
        </div>
        
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="font-headline text-2xl">Daftar Anggota Tim</CardTitle>
                        <CardDescription>
                        Pengguna berikut memiliki akses ke bisnis Anda.
                        </CardDescription>
                    </div>
                    {user?.role === 'owner' && (
                        <Button onClick={() => setInviteDialogOpen(true)}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Undang Pengguna
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Anggota</TableHead>
                    <TableHead>Peran</TableHead>
                    <TableHead>Akses Cabang</TableHead>
                    <TableHead>
                        <span className="sr-only">Aksi</span>
                    </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={4} className="h-24 text-center">
                                Memuat data tim...
                            </TableCell>
                        </TableRow>
                    ) : users.map((u) => (
                    <TableRow key={u.id}>
                        <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                            <Avatar>
                                <AvatarImage src={u.avatarUrl} alt={u.name} />
                                <AvatarFallback>{getInitials(u.name)}</AvatarFallback>
                            </Avatar>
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
                            <Button aria-haspopup="true" size="icon" variant="ghost" disabled={u.role === 'owner'}>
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
                                Tidak ada anggota tim yang ditemukan.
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
