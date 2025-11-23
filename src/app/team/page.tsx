
"use client";

import React from "react";
import { MoreHorizontal } from "lucide-react";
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
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import { UserRole, User } from "@/lib/types";
import { InviteUserDialog } from "@/components/invite-user-dialog";
import { useBranch } from "@/hooks/use-branch";
import { useRouter } from "next/navigation";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { useUser, useFirestore } from "@/firebase";

const roleVariant: Record<UserRole, "default" | "secondary" | "outline"> = {
    owner: "default",
    admin: "default",
    hr: "default",
    kasir: "secondary",
    barista: "secondary",
    waiter: "outline"
}


export default function TeamPage() {
  const { user } = useUser();
  const router = useRouter();
  const { activeBranch } = useBranch();
  const [isInviteDialogOpen, setInviteDialogOpen] = React.useState(false);
  const [users, setUsers] = React.useState<User[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [tenantId, setTenantId] = React.useState<string | null>(null);
  const db = useFirestore();

  React.useEffect(() => {
    // if (user && !['owner', 'admin', 'hr'].includes(user.role)) {
    //   router.push('/dashboard');
    // }
  }, [user, router]);
  
  React.useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    const userDocRef = doc(db, 'users', user.uid);
    const unsub = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data() as User;
        if(userData.tenant_id) {
          setTenantId(userData.tenant_id);
        } else {
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    });
    return () => unsub();
  }, [user, db]);


  React.useEffect(() => {
    if (!tenantId) {
      setIsLoading(false);
      return;
    };
    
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


  const branchUsers = React.useMemo(() => {
    if (!activeBranch) return [];
    return users.filter(u => u.branch_ids.includes(activeBranch.id));
  }, [activeBranch, users]);

  // if (!user || !['owner', 'admin', 'hr'].includes(user.role)) {
  //   return <div className="flex h-full items-center justify-center"><p>Akses Ditolak.</p></div>;
  // }

  return (
    <>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Tim</h1>
            <p className="text-muted-foreground">
              Kelola anggota tim Anda dan peran mereka untuk {activeBranch?.name}.
            </p>
          </div>
          <InviteUserDialog 
            open={isInviteDialogOpen}
            onOpenChange={setInviteDialogOpen}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Anggota Tim</CardTitle>
            <CardDescription>
              Pengguna berikut memiliki akses ke cabang ini.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Anggota</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                    <TableRow>
                        <TableCell colSpan={3} className="h-24 text-center">
                            Memuat data tim...
                        </TableCell>
                    </TableRow>
                ) : branchUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                          <Image
                              src={user.avatarUrl}
                              alt={user.name}
                              width={40}
                              height={40}
                              className="rounded-full"
                              data-ai-hint="person portrait"
                          />
                          <div>
                              <p className="font-medium">{user.name}</p>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                          </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={roleVariant[user.role]} className="capitalize">{user.role}</Badge>
                    </TableCell>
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
                          <DropdownMenuItem>Ubah Peran</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive">Hapus Pengguna</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {!isLoading && branchUsers.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={3} className="h-24 text-center">
                            Tidak ada anggota tim untuk cabang ini.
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
