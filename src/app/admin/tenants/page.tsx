
'use client';

import React, { useEffect, useState } from "react";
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
import { useFirestore } from "@/firebase";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import type { User, SubscriptionStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface Tenant {
    id: string;
    name: string;
    ownerId: string;
    createdAt: { toDate: () => Date };
}

interface TenantWithDetails extends Tenant {
    owner: User | null;
}

const statusVariant: Record<SubscriptionStatus, "default" | "secondary" | "destructive" | "outline"> = {
    trial: "secondary",
    active: "default",
    expired: "destructive",
}

export default function AdminTenantsPage() {
    const [tenants, setTenants] = useState<TenantWithDetails[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const db = useFirestore();

    useEffect(() => {
        const fetchTenantsAndOwners = async () => {
            if (!db) return;
            setIsLoading(true);
            try {
                const tenantsSnapshot = await getDocs(collection(db, "tenants"));
                const tenantsData = tenantsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tenant));

                const tenantsWithDetails = await Promise.all(
                    tenantsData.map(async (tenant) => {
                        let owner: User | null = null;
                        if (tenant.ownerId) {
                            const ownerDoc = await getDoc(doc(db, "users", tenant.ownerId));
                            if (ownerDoc.exists()) {
                                owner = { id: ownerDoc.id, ...ownerDoc.data() } as User;
                            }
                        }
                        return { ...tenant, owner };
                    })
                );
                
                setTenants(tenantsWithDetails);

            } catch (error) {
                console.error("Error fetching tenants:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchTenantsAndOwners();
    }, [db]);
  
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Manajemen Tenant
        </h1>
        <p className="text-muted-foreground">
          Lihat dan kelola semua tenant yang terdaftar di aplikasi.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Semua Tenant</CardTitle>
          <CardDescription>
            Daftar semua bisnis yang menggunakan platform Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Bisnis</TableHead>
                <TableHead>Pemilik</TableHead>
                <TableHead>Status Langganan</TableHead>
                <TableHead>Tanggal Bergabung</TableHead>
                <TableHead><span className="sr-only">Aksi</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            Memuat data tenant...
                        </TableCell>
                    </TableRow>
                ) : tenants.length > 0 ? (
                    tenants.map(tenant => (
                        <TableRow key={tenant.id}>
                            <TableCell className="font-medium">{tenant.name}</TableCell>
                            <TableCell>
                                {tenant.owner ? (
                                    <div>
                                        <p className="font-medium">{tenant.owner.name}</p>
                                        <p className="text-xs text-muted-foreground">{tenant.owner.email}</p>
                                    </div>
                                ) : (
                                    <p className="text-xs text-muted-foreground">Pemilik tidak ditemukan</p>
                                )}
                            </TableCell>
                            <TableCell>
                                {tenant.owner?.subscriptionStatus ? (
                                    <Badge variant={statusVariant[tenant.owner.subscriptionStatus]} className="capitalize">
                                        {tenant.owner.subscriptionStatus}
                                    </Badge>
                                ) : (
                                    <Badge variant="outline">Tidak diketahui</Badge>
                                )}
                            </TableCell>
                            <TableCell>{tenant.createdAt ? tenant.createdAt.toDate().toLocaleDateString('id-ID') : 'N/A'}</TableCell>
                             <TableCell className="text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button aria-haspopup="true" size="icon" variant="ghost">
                                        <MoreHorizontal className="h-4 w-4" />
                                        <span className="sr-only">Buka menu</span>
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem disabled>Nonaktifkan Tenant</DropdownMenuItem>
                                        <DropdownMenuItem disabled>Lihat Detail</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                    ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            Tidak ada data tenant untuk ditampilkan.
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
