
"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon, Bell, Moon, Sun, ChevronsUpDown, Store, Check } from "lucide-react";
import { SidebarTrigger } from "./ui/sidebar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { useNotification } from "@/contexts/notification-context";
import { useTheme } from "next-themes";
import React from "react";
import { useAuth } from "@/contexts/auth-context";
import { useBranch } from "@/contexts/branch-context";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

function BranchSwitcher() {
    const { availableBranches, activeBranch, setActiveBranch, isLoading } = useBranch();

    if (isLoading || availableBranches.length <= 1) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-48 justify-between">
                    <div className="flex items-center gap-2">
                        <Store className="h-4 w-4" />
                        <span className="truncate">{activeBranch?.name || "Pilih Cabang"}</span>
                    </div>
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48">
                <DropdownMenuLabel>Ganti Cabang</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {availableBranches.map((branch) => (
                    <DropdownMenuItem key={branch.id} onSelect={() => setActiveBranch(branch.id)}>
                        <div className="flex justify-between items-center w-full">
                           <span>{branch.name}</span>
                           {activeBranch?.id === branch.id && <Check className="h-4 w-4" />}
                        </div>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function AppHeader() {
  const { notifications, markAsRead } = useNotification();
  const { setTheme, theme } = useTheme();
  const { logout, user } = useAuth();
  const router = useRouter();
  const unreadCount = notifications.filter(n => !n.read).length;

  const getInitials = (name: string) => {
    const names = name.split(" ");
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name.substring(0, 2);
  };
  
  if (!user) {
    return null; // Should not happen in a protected route, but good practice
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 sm:px-6">
      <SidebarTrigger />

      <BranchSwitcher />

      <div className="flex-1" />

      <Button
        variant="outline"
        size="icon"
        className="rounded-full w-9 h-9"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      >
        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Ganti tema</span>
      </Button>
      
      <Popover onOpenChange={(open) => { if(!open) markAsRead() }}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="icon" className="overflow-visible rounded-full w-9 h-9 relative">
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive"></span>
              </span>
            )}
            <Bell className="h-5 w-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="grid gap-4">
            <div className="space-y-2">
              <h4 className="font-medium leading-none">Pesanan Baru</h4>
              <p className="text-sm text-muted-foreground">
                Anda memiliki {unreadCount} pesanan baru.
              </p>
            </div>
            <div className="grid gap-2">
              {notifications.length > 0 ? notifications.map((notif) => (
                <div key={notif.id} className="grid grid-cols-[25px_1fr] items-start pb-4 last:mb-0 last:pb-0">
                  <span className={`flex h-2 w-2 translate-y-1 rounded-full ${!notif.read ? 'bg-primary' : 'bg-muted'}`} />
                  <div className="grid gap-1">
                    <p className="text-sm font-medium leading-none">
                      Pesanan Baru: {notif.customerName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Meja: {notif.tableName}
                    </p>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground text-center py-4">Tidak ada notifikasi baru</p>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full w-9 h-9">
            <Avatar className="h-9 w-9">
                <AvatarImage src={user.avatarUrl} alt={user.name} />
                <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <span className="sr-only">Buka menu pengguna</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Akun Saya</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => router.push('/settings/profile')}>
            <UserIcon className="mr-2 h-4 w-4" />
            <span>Profil</span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>Dukungan</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Keluar</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

    </header>
  );
}

    