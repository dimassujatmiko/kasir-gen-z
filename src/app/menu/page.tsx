"use client";

import Image from "next/image";
import { PlusCircle, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import React from "react";
import { AddMenuItemDialog } from "@/components/add-menu-item-dialog";
import { formatCurrency } from "@/lib/utils";
import { ManageCategoriesDialog } from "@/components/manage-categories-dialog";
import { MenuItem } from "@/lib/types";

// Mock data is removed, we'll use empty arrays as placeholders
const mockMenuItems: MenuItem[] = [];

export default function MenuPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isAddDialogOpen, setAddDialogOpen] = React.useState(false);
  const [isCategoriesDialogOpen, setCategoriesDialogOpen] = React.useState(false);

  React.useEffect(() => {
    if (user && user.role !== 'owner' && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);
  
  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return <div className="flex h-full items-center justify-center"><p>Access Denied</p></div>;
  }
  
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Menu</h1>
          <p className="text-muted-foreground">
            Add, edit, and manage your coffee shop's menu items.
          </p>
        </div>
        <div className="flex gap-2">
            <ManageCategoriesDialog open={isCategoriesDialogOpen} onOpenChange={setCategoriesDialogOpen} />
            <AddMenuItemDialog open={isAddDialogOpen} onOpenChange={setAddDialogOpen} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {mockMenuItems.map((item) => (
          <Card key={item.id} className="flex flex-col">
            <CardHeader className="p-0">
              <div className="relative h-48 w-full">
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover rounded-t-lg"
                  data-ai-hint={item.imageHint}
                />
              </div>
            </CardHeader>
            <CardContent className="p-4 flex-1">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">{item.name}</CardTitle>
                <Badge variant="secondary">{item.category}</Badge>
              </div>
              <CardDescription className="mt-2">{item.description}</CardDescription>
            </CardContent>
            <CardFooter className="p-4 flex justify-between items-center">
              <p className="text-lg font-semibold">{formatCurrency(item.price)}</p>
              <div className="flex gap-2">
                <Button variant="ghost" size="icon">
                  <Edit className="h-4 w-4" />
                  <span className="sr-only">Edit</span>
                </Button>
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                   <Trash2 className="h-4 w-4" />
                   <span className="sr-only">Delete</span>
                </Button>
              </div>
            </CardFooter>
          </Card>
        ))}
         {mockMenuItems.length === 0 && (
          <div className="md:col-span-4 text-center py-10">
              <p className="text-muted-foreground">No menu items found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
