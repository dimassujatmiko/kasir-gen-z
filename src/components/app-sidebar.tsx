"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coffee,
  LayoutDashboard,
  ClipboardList,
  Users,
  Settings,
  Tags,
  Table,
  PlusCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
  SidebarFooter,
  SidebarRail,
} from "./ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/orders", icon: ClipboardList, label: "Orders" },
  {
    href: "/menu",
    icon: Coffee,
    label: "Menu",
    roles: ["owner", "admin"],
  },
  { href: "/team", icon: Users, label: "Team" },
  { href: "/tables", icon: Table, label: "Tables", roles: ["owner", "admin"] },
  { href: "/categories", icon: Tags, label: "Categories", roles: ["owner", "admin"] },
];

const settingsNavItems = [
    { href: "/settings", icon: Settings, label: "Settings" },
]

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const getInitials = (name: string) => {
    const names = name.split(" ");
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name.substring(0, 2);
  };
  
  if (!user) return null;

  const isActive = (href: string) => {
    return pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
  }

  const canCreateOrder = user.role === 'owner' || user.role === 'admin' || user.role === 'kasir';

  return (
    <Sidebar
      variant="sidebar"
      collapsible="offcanvas"
      className="group"
    >
      <SidebarRail />
      <SidebarHeader>
        <div className="flex items-center gap-3 p-2">
          <div className="bg-primary p-2 rounded-lg">
            <Coffee className="h-6 w-6 text-primary-foreground" />
          </div>
          <span className="font-headline text-2xl group-data-[collapsible=icon]:hidden">
            MultyTenant
          </span>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="p-2">
        {canCreateOrder && (
          <div className="p-2">
             <Button asChild className="w-full justify-start group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:w-auto">
               <Link href="/orders/new">
                 <PlusCircle className="group-data-[collapsible=icon]:mr-0 mr-2"/>
                 <span className="group-data-[collapsible=icon]:hidden">New Order</span>
               </Link>
             </Button>
          </div>
        )}
        <SidebarMenu>
          {navItems.map((item) =>
            !item.roles || item.roles.includes(user.role) ? (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href}>
                  <SidebarMenuButton
                    as="a"
                    isActive={isActive(item.href)}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ) : null
          )}
        </SidebarMenu>
        <SidebarSeparator />
        <SidebarMenu>
            {settingsNavItems.map((item) =>
                !item.roles || item.roles.includes(user.role) ? (
                <SidebarMenuItem key={item.href}>
                    <Link href={item.href}>
                    <SidebarMenuButton
                        as="a"
                        isActive={isActive(item.href)}
                        tooltip={item.label}
                    >
                        <item.icon />
                        <span>{item.label}</span>
                    </SidebarMenuButton>
                    </Link>
                </SidebarMenuItem>
                ) : null
            )}
        </SidebarMenu>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter className="p-2">
        <div className="flex items-center gap-3 p-2 rounded-md group-data-[collapsible=icon]:justify-center">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatarUrl} alt={user.name} data-ai-hint="person portrait" />
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden overflow-hidden">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-sidebar-foreground/70 truncate">{user.email}</p>
            </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
