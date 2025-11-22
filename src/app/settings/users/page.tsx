
"use client";

import React from "react";
import { MoreHorizontal, Edit } from "lucide-react";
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
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { EditUserDialog } from "@/components/edit-user-dialog";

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
  const [isInviteDialogOpen, setInviteDialogOpen] = React.useState(false);
  const [isEditDialogOpen, setEditDialogOpen] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  const [users, setUsers] = React.useState<User[]>([]);

  React.useEffect(() => {
    if (user && user.role !== 'owner') {
      router.push('/dashboard');
    }
  }, [user, router]);
  
  const handleEditClick = (userToEdit: User) => {
    setSelectedUser(userToEdit);
    setEditDialogOpen(true);
  }

  const handleUpdateUser = (updatedUser: User) => {
    setUsers(prevUsers => prevUsers.map(u => u.id === updatedUser.id ? updatedUser : u));
  }

  if (!user || user.role !== 'owner') {
    return <div className="flex h-full items-center justify-center"><p>Access Denied. Only owners can manage all users.</p></div>;
  }

  return (
    <>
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
            <h1 className="text-3xl font-bold tracking-tight font-headline">User Management</h1>
            <p className="text-muted-foreground">
              Manage all users across all branches.
            </p>
          </div>
          <InviteUserDialog 
            open={isInviteDialogOpen}
            onOpenChange={setInviteDialogOpen}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">All Users</CardTitle>
            <CardDescription>
              The following users have access to your business.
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
                {users.map((u) => (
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
                            {u.branch_ids.map(id => <Badge key={id} variant="outline">{id}</Badge>)}
                        </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost" disabled={u.id === user.id}>
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onSelect={() => handleEditClick(u)}>
                            <Edit className="mr-2 h-4 w-4" /> Edit User
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {users.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            No users found.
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
