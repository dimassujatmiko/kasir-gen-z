
"use client";

import { usePathname } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon, Bell, Moon, Sun, Search, X } from "lucide-react";
import { SidebarTrigger } from "./ui/sidebar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { useNotification } from "@/contexts/notification-context";
import { useTheme } from "next-themes";
import React from "react";
import { useAuth } from "@/contexts/auth-context";
import { useNewOrder } from "@/contexts/new-order-context";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { mockMenuCategories } from "@/lib/mock-data";


function NewOrderFilters() {
  const { searchTerm, setSearchTerm, selectedCategory, setSelectedCategory } = useNewOrder();

  return (
    <div className="flex items-center gap-4 flex-1">
        <div className="relative flex-1 md:grow-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
                placeholder="Search menu items..."
                className="pl-10 w-full md:w-[200px] lg:w-[300px]"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
                <Button 
                variant="ghost" 
                size="icon" 
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setSearchTerm('')}
                >
                <X className="h-4 w-4" />
                </Button>
            )}
        </div>
        <Select onValueChange={(value) => setSelectedCategory(value === 'all' ? null : value)} value={selectedCategory || 'all'}>
            <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select Category" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {mockMenuCategories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                        {category.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    </div>
  );
}


export function AppHeader() {
  const { notifications, markAsRead } = useNotification();
  const { setTheme, theme } = useTheme();
  const { logout, user } = useAuth();
  const pathname = usePathname();
  const unreadCount = notifications.filter(n => !n.read).length;

  const isNewOrderPage = pathname === '/orders/new';

  const getInitials = (name: string) => {
    const names = name.split(" ");
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name.substring(0, 2);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 sm:px-6">
      <SidebarTrigger />

      {isNewOrderPage ? <NewOrderFilters /> : <div className="flex-1" />}

      <Button
        variant="outline"
        size="icon"
        className="rounded-full w-9 h-9"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      >
        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Toggle theme</span>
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
              <h4 className="font-medium leading-none">New Orders</h4>
              <p className="text-sm text-muted-foreground">
                You have {unreadCount} new orders.
              </p>
            </div>
            <div className="grid gap-2">
              {notifications.length > 0 ? notifications.map((notif) => (
                <div key={notif.id} className="grid grid-cols-[25px_1fr] items-start pb-4 last:mb-0 last:pb-0">
                  <span className={`flex h-2 w-2 translate-y-1 rounded-full ${!notif.read ? 'bg-primary' : 'bg-muted'}`} />
                  <div className="grid gap-1">
                    <p className="text-sm font-medium leading-none">
                      New Order: {notif.customerName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Table: {notif.tableName}
                    </p>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground text-center py-4">No new notifications</p>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="rounded-full w-9 h-9">
            <UserIcon className="h-5 w-5" />
            <span className="sr-only">Toggle user menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>My Account</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Settings</DropdownMenuItem>
          <DropdownMenuItem>Support</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

    </header>
  );
}
