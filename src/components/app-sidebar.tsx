
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Settings,
  Store,
  PlusCircle,
  Package,
  BookCopy,
  ChefHat,
  Building,
  Table as TableIcon,
  ShoppingBasket,
  Wallet,
  User as UserIcon,
  BookOpen,
  AreaChart,
  Truck,
  ShieldCheck,
  FileText,
  DollarSign,
  Activity,
  AlertCircle,
  Image,
} from "lucide-react";
import { useUser } from "@/firebase";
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
  SidebarGroup,
  SidebarGroupLabel,
} from "./ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import * as React from "react";
import { useBranch } from "@/hooks/use-branch";

const navGroups = {
  main: [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dasbor" },
  ],
  operations: [
    { 
      href: "/cashier", 
      icon: ShoppingBasket, 
      label: "Kasir", 
      roles: ["owner", "admin", "kasir"] 
    },
    { href: "/orders", icon: ClipboardList, label: "Pesanan" },
    {
      href: "/kitchen",
      icon: ChefHat,
      label: "Dapur",
      roles: ["owner", "admin", "barista", "waiter"],
    },
  ],
  management: [
    {
      href: "/menu",
      icon: BookOpen,
      label: "Menu",
      roles: ["owner", "admin"],
    },
    {
      href: "/media",
      icon: Image,
      label: "File Manager",
      roles: ["owner", "admin"],
    },
    {
      href: "/recipes",
      icon: BookCopy,
      label: "Resep",
      roles: ["owner", "admin"],
    },
    {
      href: "/inventory",
      icon: Package,
      label: "Inventaris",
      roles: ["owner", "admin"],
    },
    { 
        href: "/reports", 
        icon: AreaChart, 
        label: "Keuangan", 
        roles: ["owner", "admin"] 
    },
    {
      href: "/hrd",
      icon: Users,
      label: "HRD",
      roles: ["owner", "admin", "hr"],
      subItems: [
        { href: "/team", label: "Anggota Tim", icon: Users },
        { href: "/payroll", label: "Penggajian", icon: Wallet },
      ]
    },
  ],
  setup: [
    {
      href: "/suppliers",
      icon: Truck,
      label: "Pemasok",
      roles: ["owner", "admin"],
    },
    {
      href: "/tables",
      icon: TableIcon,
      label: "Meja",
      roles: ["owner", "admin"],
    },
    { 
        href: "/settings", 
        icon: Settings, 
        label: "Pengaturan",
        roles: ["owner", "admin"],
        subItems: [
            { href: "/settings/profile", label: "Profil", icon: UserIcon },
            { href: "/settings/branches", label: "Cabang", icon: Building, roles: ["owner"] },
            { href: "/settings/users", label: "Manajemen Pengguna", icon: Users, roles: ["owner"] },
        ]
    },
  ],
  superadmin: [
    { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/admin/tenants", icon: Building, label: "Tenants" },
    { href: "/admin/users", icon: Users, label: "Users"},
    { href: "/admin/billing", icon: FileText, label: "Billing" },
    { href: "/admin/payments", icon: DollarSign, label: "Payments" },
    { href: "/admin/logs", icon: Activity, label: "Activity Logs" },
    { href: "/admin/errors", icon: AlertCircle, label: "Error Logs" },
  ]
};

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { activeBranch } = useBranch();
  const [openItems, setOpenItems] = React.useState<string[]>([]);
  
  if (!user) return null;

  const isActive = (href: string) => {
    return pathname === href;
  }
  const isParentActive = (href: string) => {
    return pathname.startsWith(href);
  }
  
  React.useEffect(() => {
    const activeParent = [...navGroups.management, ...navGroups.setup].find(item => item.href && isParentActive(item.href) && !isActive(item.href));
    if (activeParent) {
        setOpenItems(prev => [...new Set([...prev, activeParent.href])]);
    }
  }, [pathname]);

  const userHasAccess = (item: { roles?: string[] }) => {
    return !item.roles || item.roles.includes(user.role);
  };
  
  const renderNavGroup = (items: (typeof navGroups.main | typeof navGroups.operations | typeof navGroups.management | typeof navGroups.setup)[number][]) => {
    return items.map((item) =>
      userHasAccess(item) ? (
        item.subItems ? (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              size="lg"
              isActive={isParentActive(item.href)}
              tooltip={item.label}
              onClick={() => setOpenItems(prev => prev.includes(item.href) ? prev.filter(i => i !== item.href) : [...prev, item.href])}
            >
              <item.icon />
              <span>{item.label}</span>
            </SidebarMenuButton>
            {(isParentActive(item.href) || openItems.includes(item.href)) && (
              <SidebarMenuSub>
                {item.subItems.map(subItem => 
                  userHasAccess(subItem) ? (
                    <SidebarMenuSubItem key={subItem.href}>
                      <SidebarMenuSubButton size="lg" href={subItem.href} isActive={isActive(subItem.href)}>
                        <subItem.icon/>
                        <span>{subItem.label}</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ) : null
                )}
              </SidebarMenuSub>
            )}
          </SidebarMenuItem>
        ) : (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              size="lg"
              isActive={isActive(item.href)}
              tooltip={item.label}
            >
              <Link href={item.href}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      ) : null
    );
  };


  return (
    <Sidebar
      variant="sidebar"
      collapsible="offcanvas"
      className="group"
    >
      <SidebarRail />
      <SidebarHeader className="p-0">
          <div className="flex items-center gap-3 p-2">
            <div className="bg-primary p-2 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 375 374.999991" preserveAspectRatio="xMidYMid" className="h-6 w-6 text-primary-foreground stroke-current fill-current"><path d="M 368.234375 187.488281 C 368.234375 235.773438 349.4375 281.167969 315.292969 315.300781 C 281.15625 349.4375 235.761719 368.246094 187.476562 368.246094 C 143.679688 368.246094 102.261719 352.773438 69.460938 324.417969 C 66.097656 321.515625 62.832031 318.480469 59.664062 315.3125 C 58.980469 314.628906 58.320312 313.929688 57.644531 313.238281 L 65.78125 302.132812 L 219.464844 92.332031 L 147.472656 92.332031 C 124.976562 92.332031 109.070312 94.875 99.753906 99.9375 C 90.292969 105.152344 83.089844 115.363281 78.164062 130.585938 L 73.425781 130.585938 C 73.5625 124.140625 74.722656 113.308594 76.925781 98.09375 C 78.019531 90.6875 78.566406 85.480469 78.566406 82.464844 C 78.566406 82.054688 78.421875 79.515625 78.152344 74.859375 C 91.996094 76.5 110.78125 77.328125 134.507812 77.328125 L 250.09375 77.328125 L 77.5 313.429688 C 106.929688 339.160156 145.417969 354.769531 187.488281 354.769531 C 279.726562 354.769531 354.761719 279.726562 354.761719 187.488281 C 354.761719 151.191406 343.128906 117.5625 323.410156 90.113281 L 332.121094 79.046875 C 355.558594 110.15625 368.234375 147.847656 368.234375 187.488281 Z M 187.488281 20.207031 C 225.003906 20.207031 259.679688 32.625 287.621094 53.574219 L 109.425781 294.105469 L 225.628906 294.105469 C 240.855469 294.105469 257.71875 294.921875 276.230469 296.574219 C 276.777344 290.953125 279.3125 280.945312 283.835938 266.539062 C 288.640625 251.3125 291.175781 240.691406 291.445312 234.660156 L 286.707031 234.660156 C 280.945312 247.546875 272.789062 258.105469 262.234375 266.328125 C 251.265625 274.835938 232.8125 279.082031 206.910156 279.082031 L 140.882812 279.082031 L 300.058594 63.859375 L 308.15625 52.921875 C 304.140625 49.308594 299.984375 45.878906 295.699219 42.671875 C 264.625 19.351562 227.03125 6.730469 187.488281 6.730469 C 139.203125 6.730469 93.808594 25.535156 59.671875 59.671875 C 25.527344 93.808594 6.730469 139.203125 6.730469 187.488281 C 6.730469 220.53125 15.546875 252.214844 32.050781 279.871094 L 41.980469 269.9375 C 28.128906 245.589844 20.207031 217.445312 20.207031 187.488281 C 20.207031 95.25 95.242188 20.207031 187.488281 20.207031 Z M 187.488281 20.207031 " fill="currentColor" fillOpacity="1" fillRule="nonzero" /></svg>
            </div>
            <div className="flex flex-col truncate">
                <span className="font-semibold text-sm truncate">Kasir Gen Z</span>
                <span className="text-xs text-muted-foreground truncate -mt-0.5">Aplikasi Kasir</span>
            </div>
          </div>
          <SidebarSeparator />
      </SidebarHeader>
      
      <SidebarContent className="p-2">
        {user.role === 'superadmin' ? (
          <SidebarGroup>
            <SidebarGroupLabel>Super Admin</SidebarGroupLabel>
            <SidebarMenu>
              {navGroups.superadmin.map(item => (
                 <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    size="lg"
                    isActive={isParentActive(item.href)}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ) : (
          <>
            <SidebarMenu>
                {renderNavGroup(navGroups.main)}
            </SidebarMenu>
            
            <SidebarGroup>
                <SidebarGroupLabel>Operasional</SidebarGroupLabel>
                <SidebarMenu>{renderNavGroup(navGroups.operations)}</SidebarMenu>
            </SidebarGroup>
            
            <SidebarGroup>
                <SidebarGroupLabel>Manajemen</SidebarGroupLabel>
                <SidebarMenu>{renderNavGroup(navGroups.management)}</SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
                <SidebarGroupLabel>Pengaturan</SidebarGroupLabel>
                <SidebarMenu>{renderNavGroup(navGroups.setup)}</SidebarMenu>
            </SidebarGroup>
          </>
        )}

      </SidebarContent>

    </Sidebar>
  );
}
