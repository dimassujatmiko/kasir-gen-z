
"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useFirestore } from "@/firebase";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import type { Tenant, User, Branch } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Building, Users, PersonStanding, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const getInitials = (name: string | null | undefined) => {
  if (!name) return "";
  const names = name.split(" ");
  if (names.length > 1) {
    return names[0][0] + names[names.length - 1][0];
  }
  return name.substring(0, 2);
};


export default function TenantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.tenantId as string;
  const db = useFirestore();

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [owner, setOwner] = useState<User | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!tenantId || !db) return;

    setIsLoading(true);

    const tenantRef = doc(db, "tenants", tenantId);
    const unsubTenant = onSnapshot(tenantRef, (docSnap) => {
      if (docSnap.exists()) {
        const tenantData = { id: docSnap.id, ...docSnap.data() } as Tenant;
        setTenant(tenantData);

        // Fetch owner
        const ownerRef = doc(db, "users", tenantData.ownerId);
        onSnapshot(ownerRef, (ownerSnap) => {
          if (ownerSnap.exists()) {
            setOwner({ id: ownerSnap.id, ...ownerSnap.data() } as User);
          }
        });

      } else {
        setTenant(null);
      }
    });

    const branchesQuery = query(collection(db, "branches"), where("tenant_id", "==", tenantId));
    const unsubBranches = onSnapshot(branchesQuery, (snapshot) => {
      setBranches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch)));
    });

    const usersQuery = query(collection(db, "users"), where("tenant_id", "==", tenantId));
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User)));
    });
    
    // A bit of a timeout to let all data load
    setTimeout(() => setIsLoading(false), 1000);

    return () => {
      unsubTenant();
      unsubBranches();
      unsubUsers();
    };

  }, [tenantId, db]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold">Tenant tidak ditemukan</h2>
        <p className="text-muted-foreground">Tenant dengan ID ini mungkin tidak ada.</p>
        <Button onClick={() => router.back()} className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Daftar Tenant
        </Button>
        <h1 className="text-3xl font-bold tracking-tight font-headline">Detail Tenant: {tenant.name}</h1>
        <p className="text-muted-foreground">Ringkasan lengkap untuk {tenant.name}.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pemilik Tenant</CardTitle>
                <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                {owner ? (
                    <div className="flex items-center gap-3">
                         <Avatar>
                            <AvatarImage src={owner.avatarUrl} alt={owner.name} />
                            <AvatarFallback>{getInitials(owner.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-semibold">{owner.name}</p>
                            <p className="text-xs text-muted-foreground">{owner.email}</p>
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">Memuat info pemilik...</p>
                )}
            </CardContent>
        </Card>
         <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Cabang</CardTitle>
                <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{branches.length}</div>
                <p className="text-xs text-muted-foreground">Total cabang yang terdaftar</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Pengguna</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{users.length}</div>
                <p className="text-xs text-muted-foreground">Total pengguna di tenant ini</p>
            </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Daftar Cabang</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nama</TableHead>
                            <TableHead>Lokasi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {branches.map(branch => (
                            <TableRow key={branch.id}>
                                <TableCell className="font-medium">{branch.name}</TableCell>
                                <TableCell>{branch.location}</TableCell>
                            </TableRow>
                        ))}
                         {branches.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={2} className="h-24 text-center">Tidak ada cabang.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Daftar Pengguna</CardTitle>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nama</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Peran</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map(user => (
                            <TableRow key={user.id}>
                                <TableCell className="font-medium">{user.name}</TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell><Badge variant="secondary" className="capitalize">{user.role}</Badge></TableCell>
                            </TableRow>
                        ))}
                         {users.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={3} className="h-24 text-center">Tidak ada pengguna.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
