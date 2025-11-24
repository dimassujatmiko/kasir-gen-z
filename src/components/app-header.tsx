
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
import { useTheme } from "next-themes";
import React from "react";
import { useBranch } from "@/hooks/use-branch";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Skeleton } from "./ui/skeleton";
import { useUser } from "@/firebase/auth/use-user";

function BranchSwitcher() {
    const { availableBranches, activeBranch, setActiveBranch, isLoading } = useBranch();

    if (isLoading) {
        return <Skeleton className="h-9 w-48" />;
    }
    
    if (availableBranches.length <= 1) {
        return (
             <Button variant="ghost" className="pointer-events-none h-auto p-1">
                <Store className="h-5 w-5 text-muted-foreground mr-2" />
                <div>
                    <p className="font-semibold text-sm">{activeBranch?.name}</p>
                    <p className="text-xs text-muted-foreground">{activeBranch?.location}</p>
                </div>
            </Button>
        )
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-auto p-1">
                     <div className="flex items-center gap-2">
                        <Store className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="font-semibold text-sm text-left">{activeBranch?.name}</p>
                            <p className="text-xs text-muted-foreground text-left">{activeBranch?.location}</p>
                        </div>
                    </div>
                    <ChevronsUpDown className="h-4 w-4 opacity-50 ml-2" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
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

const getInitials = (name: string | null | undefined) => {
  if (!name) return "";
  const names = name.split(" ");
  if (names.length > 1) {
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

export function AppHeader() {
  const { notifications, markAsRead } = { notifications: [], markAsRead: () => {} }; // useNotification();
  const { setTheme, theme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { user, isUserLoading, signOut } = useUser();

  const onSignOut = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <div className="border-b">
      <div className="flex h-16 items-center px-4">
        <SidebarTrigger className="md:hidden mr-4" />
        {user?.role !== 'superadmin' && <BranchSwitcher />}
        <div className="ml-auto flex items-center space-x-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon">
                <Bell className="h-5 w-5" />
                <span className="sr-only">View notifications</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">Notifications</p>
                {notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                      onClick={() => markAsRead(notification.id)}
                    >
                      {notification.label}
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No notifications</p>
                )}
              </div>
            </PopoverContent>
          </Popover>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-auto w-auto p-1">
                {isUserLoading ? (
                    <Skeleton className="h-8 w-8 rounded-full" />
                ) : (
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.photoURL ?? undefined} alt={user?.displayName || ""} />
                    <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                  </Avatar>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/settings/profile")}>
                <UserIcon className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
