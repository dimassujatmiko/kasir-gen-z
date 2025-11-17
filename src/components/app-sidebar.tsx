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
} from "./ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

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
];

const settingsNavItems = [
    { href: "/settings", icon: Settings, label: "Settings" },
    { href: "/settings/categories", icon: Tags, label: "Categories", roles: ["owner", "admin"] },
    { href: "/settings/tables", icon: Table, label: "Tables", roles: ["owner", "admin"] },
]

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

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

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="group"
    >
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
