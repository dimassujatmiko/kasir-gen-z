
"use client";

import React from "react";
import Image from "next/image";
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
import { Badge } from "@/components/ui/badge";
import { User, UserRole } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Mock data is removed, we'll use empty arrays as placeholders
const mockUsers: User[] = [
    // We need at least one user to be able to log in.
    { id: 'user-1', name: 'Alex Doe', email: 'owner@coffeeshop.com', role: 'owner', tenant_id: 'tenant-1', branch_ids: ['branch-1', 'branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar1/100/100' },
    { id: 'user-2', name: 'Brenda Smith', email: 'admin@coffeeshop.com', role: 'admin', tenant_id: 'tenant-1', branch_ids: ['branch-1'], avatarUrl: 'https://picsum.photos/seed/avatar2/100/100' },
    { id: 'user-3', name: 'Charlie Brown', email: 'kasir.jakarta@coffeeshop.com', role: 'kasir', tenant_id: 'tenant-1', branch_ids: ['branch-1'], avatarUrl: 'https://picsum.photos/seed/avatar3/100/100' },
    { id: 'user-4', name: 'Diana Prince', email: 'barista.bandung@coffeeshop.com', role: 'barista', tenant_id: 'tenant-1', branch_ids: ['branch-2'], avatarUrl: 'https://picsum.photos/seed/avatar4/100/100' },
];


const roleVariant: Record<UserRole, "default" | "secondary" | "outline"> = {
    owner: "default",
    admin: "default",
    kasir: "secondary",
    barista: "secondary",
    waiter: "outline"
}


export default function UsersPage() {
    const { user } = useAuth();
    const router = useRouter();

    React.useEffect(() => {
        if (user && user.role !== 'owner') {
          router.push('/dashboard');
        }
    }, [user, router]);

    if (!user || user.role !== 'owner') {
        return <div className="flex h-full items-center justify-center"><p>Access Denied. Only owners can manage users.</p></div>;
    }

  return (
    <div className="space-y-8">
        <div className="flex items-center justify-between">
            <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">
                User Management
            </h1>
            <p className="text-muted-foreground">
                View, add, or edit users across all your branches.
            </p>
            </div>
            <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add User
            </Button>
        </div>

        <Card>
            <CardHeader>
            <CardTitle>All Users</CardTitle>
            <CardDescription>
                A list of all users in your organization.
            </CardDescription>
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Branches</TableHead>
                    <TableHead>
                    <span className="sr-only">Actions</span>
                    </TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {mockUsers.map((u) => (
                    <TableRow key={u.id}>
                    <TableCell>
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
                            {u.branch_ids.map(id => (
                                <Badge key={id} variant="outline">Branch {id.slice(-1)}</Badge>
                            ))}
                        </div>
                    </TableCell>
                    <TableCell className="text-right">
                        <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem>Edit User</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive focus:text-destructive">Delete User</DropdownMenuItem>
                        </DropdownMenuContent>
                        </DropdownMenu>
                    </TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
    </div>
  );
}

