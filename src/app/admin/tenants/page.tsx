
'use client';

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
import { useFirestore, useUser } from "@/firebase";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";
import type { User, SubscriptionStatus, Tenant as TenantType } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
    DropdownMenu, 
    DropdownMenuContent, 
    DropdownMenuItem, 
    DropdownMenuTrigger,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
    DropdownMenuPortal,
    DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { cn } from "@/lib/utils";


interface Tenant extends TenantType {
    id: string;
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
    const [tenantsWithDetails, setTenantsWithDetails] = useState<TenantWithDetails[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const db = useFirestore();
    const { toast } = useToast();
    const { user: superAdminUser } = useUser();

    const [disableTarget, setDisableTarget] = useState<TenantWithDetails | null>(null);

    useEffect(() => {
        if (!db) return;
        setIsLoading(true);

        const unsubTenants = onSnapshot(collection(db, "tenants"), (tenantsSnapshot) => {
            const tenantsData = tenantsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tenant));
            
            const unsubUsers = onSnapshot(collection(db, "users"), (usersSnapshot) => {
                const usersData = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
                
                const details = tenantsData.map(tenant => {
                    const owner = usersData.find(u => u.id === tenant.ownerId) || null;
                    return { ...tenant, owner };
                });

                setTenantsWithDetails(details);
                setIsLoading(false);
            }, (error) => {
                console.error("Error fetching users:", error);
                setIsLoading(false);
            });

            return unsubUsers;
        }, (error) => {
            console.error("Error fetching tenants:", error);
            setIsLoading(false);
        });

        return () => {
            unsubTenants();
        };
    }, [db]);

    const handleStatusChange = async (ownerId: string | undefined, newStatus: SubscriptionStatus) => {
        if (!ownerId) {
            toast({
                variant: "destructive",
                title: "Gagal Mengubah Status",
                description: "ID pemilik tidak ditemukan untuk tenant ini."
            });
            return;
        }

        const userDocRef = doc(db, "users", ownerId);
        try {
            await updateDoc(userDocRef, {
                subscriptionStatus: newStatus
            });
            toast({
                title: "Status Langganan Diperbarui",
                description: `Status telah diubah menjadi ${newStatus}.`,
            });
        } catch (error) {
            console.error("Error updating subscription status:", error);
            toast({
                variant: "destructive",
                title: "Gagal Mengubah Status",
                description: "Terjadi kesalahan saat memperbarui status di database."
            });
        }
    };
    
    const handleDisableTenant = async () => {
        if (!disableTarget || !superAdminUser) return;

        try {
            const idToken = await superAdminUser.getIdToken(true); // Force refresh token
            const response = await fetch('/api/admin/disable-tenant', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({ tenantId: disableTarget.id }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Gagal menonaktifkan tenant.");
            }

            toast({
                title: "Tenant Dinonaktifkan",
                description: `Tenant ${disableTarget.name} dan semua penggunanya telah dinonaktifkan.`,
            });

        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Gagal Menonaktifkan",
                description: error.message,
            });
        } finally {
            setDisableTarget(null);
        }
    };
  
  return (
    <>
    <ConfirmationDialog
        open={!!disableTarget}
        onOpenChange={(open) => !open && setDisableTarget(null)}
        onConfirm={handleDisableTenant}
        title={`Nonaktifkan Tenant "${disableTarget?.name}"?`}
        description={`Tindakan ini akan menonaktifkan SEMUA pengguna yang terkait dengan tenant ini, mencegah mereka untuk masuk. Anda dapat mengubah status langganan menjadi 'aktif' nanti untuk mengaktifkannya kembali.`}
    />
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
                ) : tenantsWithDetails.length > 0 ? (
                    tenantsWithDetails.map(tenant => (
                        <TableRow key={tenant.id} className={cn(tenant.status === 'disabled' && 'bg-muted/50')}>
                            <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                    <span>{tenant.name}</span>
                                    {tenant.status === 'disabled' && <Badge variant="destructive">Disabled</Badge>}
                                </div>
                            </TableCell>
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
                                        <DropdownMenuSub>
                                            <DropdownMenuSubTrigger>
                                                <span>Ubah Status Langganan</span>
                                            </DropdownMenuSubTrigger>
                                            <DropdownMenuPortal>
                                                <DropdownMenuSubContent sideOffset={2} alignOffset={-5}>
                                                    <DropdownMenuItem onSelect={() => handleStatusChange(tenant.owner?.id, 'trial')}>Trial</DropdownMenuItem>
                                                    <DropdownMenuItem onSelect={() => handleStatusChange(tenant.owner?.id, 'active')}>Active</DropdownMenuItem>
                                                    <DropdownMenuItem onSelect={() => handleStatusChange(tenant.owner?.id, 'expired')}>Expired</DropdownMenuItem>
                                                </DropdownMenuSubContent>
                                            </DropdownMenuPortal>
                                        </DropdownMenuSub>
                                        <DropdownMenuItem asChild>
                                            <Link href={`/admin/tenants/${tenant.id}`}>
                                                <ExternalLink className="mr-2 h-4 w-4" />
                                                Lihat Detail
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator/>
                                        <DropdownMenuItem 
                                            className="text-destructive focus:text-destructive"
                                            onSelect={() => setDisableTarget(tenant)}
                                            disabled={tenant.status === 'disabled'}
                                        >
                                            Nonaktifkan Tenant
                                        </DropdownMenuItem>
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
    </>
  );
}
