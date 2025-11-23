'use client';

import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users, Building, FileText, DollarSign } from "lucide-react";
import { useFirestore } from "@/firebase";
import { collection, onSnapshot } from "firebase/firestore";

export default function SuperAdminDashboard() {
  const [tenantCount, setTenantCount] = React.useState(0);
  const [userCount, setUserCount] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);
  const db = useFirestore();

  React.useEffect(() => {
    if (!db) return;

    const unsubTenants = onSnapshot(collection(db, 'tenants'), (snapshot) => {
        setTenantCount(snapshot.size);
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
        setUserCount(snapshot.size);
    });
    
    setIsLoading(false);

    return () => {
        unsubTenants();
        unsubUsers();
    }
  }, [db]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Dasbor Superadmin
        </h1>
        <p className="text-muted-foreground">
          Ringkasan statistik platform Anda secara keseluruhan.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tenant</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : tenantCount}</div>
            <p className="text-xs text-muted-foreground">Total bisnis yang terdaftar.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pengguna</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : userCount}</div>
            <p className="text-xs text-muted-foreground">Total pengguna di semua tenant.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Segera Hadir</div>
            <p className="text-xs text-muted-foreground">Pendapatan kotor dari langganan.</p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paket Aktif</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Segera Hadir</div>
            <p className="text-xs text-muted-foreground">Distribusi langganan aktif.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
