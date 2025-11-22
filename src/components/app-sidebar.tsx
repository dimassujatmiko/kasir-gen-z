"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Settings,
  Table,
  PlusCircle,
  Package,
  TrendingUp,
  BookCopy,
  ChefHat,
  Contact,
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "./ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import * as React from "react";

const MenuIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" xmlSpace="preserve" style={{fillRule:'evenodd',clipRule:'evenodd',strokeLinecap:'round',strokeLinejoin:'round',strokeMiterlimit:2}} {...props}><path style={{fill:'none'}} d="M0 0h64v64H0z"/><path d="M14.936 21.814v2.849M14.936 29.221v3.419M14.936 36.628v3.419M14.936 44.035v3.418M14.936 51.442v2.448a2.11 2.11 0 0 0 2.11 2.11h29.91a2.11 2.11 0 0 0 2.109-2.11V9.11A2.112 2.112 0 0 0 46.956 7h-29.91a2.11 2.11 0 0 0-2.11 2.11v8.716" style={{fill:'none',stroke:'currentColor',strokeWidth:'2px'}}/><path d="M14.936 14.407h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 21.814h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 29.221h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 36.628h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 44.035h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.743 1.536 1.743h4.989c.848 0 1.536-.78 1.536-1.743v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M36.331 17.819a9.142 9.142 0 0 0 .21-2.53 1.929 1.929 0 0 0-3.458-1.129c-2.342 2.937-5.743 7.348-7.889 10.132a3.823 3.823 0 0 0 .268 4.982l.002.001a3.877 3.877 0 0 0 5.289.288l9.572-8.022a1.992 1.992 0 0 0-1.093-3.509c-2.417-.196-5.528.268-8.188 3.041-.693.722-2.348 2.562-4.015 8.895" style={{fill:'none',strokeWidth:'2px'}}/><path d="M35.423 13.514a1.043 1.043 0 0 1 1.518 0c.112.116.195.253.247.398a1.042 1.042 0 0 1 1.446.069c.139.145.232.32.279.505.38-.146.824-.059 1.129.259.305.318.388.781.249 1.177.177.049.345.146.484.291.395.412.417 1.068.066 1.507.139.055.27.14.382.257a1.154 1.154 0 0 1 0 1.583M24.472 49.163h15.057M28.99 42.326h6.022M28.99 38.337h6.022M49.065 8.14h.894c1.17 0 2.118 1.076 2.118 2.404v41.912c0 1.328-.948 2.404-2.118 2.404h-.894" style={{fill:'none',strokeWidth:'2px'}}/></svg>
);


const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { 
    href: "/cashier", 
    icon: Contact, 
    label: "Cashier", 
    roles: ["owner", "admin", "kasir"] 
  },
  { href: "/orders", icon: ClipboardList, label: "Orders" },
  {
    href: "/kitchen",
    icon: ChefHat,
    label: "Kitchen Display",
    roles: ["owner", "admin", "barista"],
  },
  {
    href: "/menu",
    icon: MenuIcon,
    label: "Menu",
    roles: ["owner", "admin"],
  },
  {
    href: "/recipes",
    icon: BookCopy,
    label: "Recipes",
    roles: ["owner", "admin"],
  },
  {
    href: "/inventory",
    icon: Package,
    label: "Inventory",
    roles: ["owner", "admin"],
  },
  {
    href: "/reports", 
    icon: TrendingUp, 
    label: "Reports", 
    roles: ["owner", "admin"] 
  },
  {
    href: "/suppliers",
    icon: Users,
    label: "Suppliers",
    roles: ["owner", "admin"],
  },
  { href: "/team", icon: Users, label: "Team" },
];

const settingsNavItems = [
    { 
        href: "/settings", 
        icon: Settings, 
        label: "Settings",
        roles: ["owner", "admin"],
        subItems: [
            { href: "/tables", label: "Tables & Layout" },
        ]
    },
]

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [openItems, setOpenItems] = React.useState<string[]>([]);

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

  const isSubItemActive = (href: string) => {
    return pathname === href;
  }
  
  React.useEffect(() => {
    const activeParent = settingsNavItems.find(item => item.subItems?.some(sub => isActive('/settings' + sub.href)));
    if (activeParent) {
        setOpenItems(prev => [...new Set([...prev, activeParent.href])]);
    }
  }, [pathname]);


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
            <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" xmlSpace="preserve" style={{fillRule:'evenodd',clipRule:'evenodd',strokeLinecap:'round',strokeLinejoin:'round',strokeMiterlimit:2}} className="h-6 w-6 text-primary-foreground stroke-current"><path style={{fill:'none'}} d="M0 0h64v64H0z"/><path d="M14.936 21.814v2.849M14.936 29.221v3.419M14.936 36.628v3.419M14.936 44.035v3.418M14.936 51.442v2.448a2.11 2.11 0 0 0 2.11 2.11h29.91a2.11 2.11 0 0 0 2.109-2.11V9.11A2.112 2.112 0 0 0 46.956 7h-29.91a2.11 2.11 0 0 0-2.11 2.11v8.716" style={{fill:'none',strokeWidth:'2px'}}/><path d="M14.936 14.407h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 21.814h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 29.221h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 36.628h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.744 1.536 1.744h4.989c.848 0 1.536-.781 1.536-1.744v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M14.936 44.035h-2.039c-.814 0-1.474.749-1.474 1.673v.002c0 .963.688 1.743 1.536 1.743h4.989c.848 0 1.536-.78 1.536-1.743v-.002c0-.444-.156-.869-.432-1.183a1.389 1.389 0 0 0-1.042-.49M36.331 17.819a9.142 9.142 0 0 0 .21-2.53 1.929 1.929 0 0 0-3.458-1.129c-2.342 2.937-5.743 7.348-7.889 10.132a3.823 3.823 0 0 0 .268 4.982l.002.001a3.877 3.877 0 0 0 5.289.288l9.572-8.022a1.992 1.992 0 0 0-1.093-3.509c-2.417-.196-5.528.268-8.188 3.041-.693.722-2.348 2.562-4.015 8.895" style={{fill:'none',strokeWidth:'2px'}}/><path d="M35.423 13.514a1.043 1.043 0 0 1 1.518 0c.112.116.195.253.247.398a1.042 1.042 0 0 1 1.446.069c.139.145.232.32.279.505.38-.146.824-.059 1.129.259.305.318.388.781.249 1.177.177.049.345.146.484.291.395.412.417 1.068.066 1.507.139.055.27.14.382.257a1.154 1.154 0 0 1 0 1.583M24.472 49.163h15.057M28.99 42.326h6.022M28.99 38.337h6.022M49.065 8.14h.894c1.17 0 2.118 1.076 2.118 2.404v41.912c0 1.328-.948 2.404-2.118 2.404h-.894" style={{fill:'none',strokeWidth:'2px'}}/></svg>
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
                <SidebarMenuButton
                    asChild
                    isActive={isActive(item.href)}
                    tooltip={item.label}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ) : null
          )}
        </SidebarMenu>
        <SidebarSeparator />
         <SidebarMenu>
          {settingsNavItems.map((item) =>
            !item.roles || item.roles.includes(user.role) ? (
              <SidebarMenuItem key={item.href}>
                 <SidebarMenuButton
                    onClick={() => setOpenItems(openItems.includes(item.href) ? openItems.filter(i => i !== item.href) : [...openItems, item.href])}
                    isActive={isActive(item.href)}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {openItems.includes(item.href) && item.subItems && (
                  <SidebarMenuSub>
                    {item.subItems.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.href}>
                        <Link href={'/settings' + subItem.href}>
                          <SidebarMenuSubButton as="a" isActive={isSubItemActive('/settings' + subItem.href)}>
                            <span>{subItem.label}</span>
                          </SidebarMenuSubButton>
                        </Link>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                )}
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
