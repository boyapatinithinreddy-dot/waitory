"use client";

import {
  CreditCardIcon,
  SettingsIcon,
  ShoppingBagIcon,
  StoreIcon,
  TrendingUpIcon,
  UsersIcon,
  UtensilsCrossedIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

export type LocationNavItem = { id: string; name: string };

export function DashboardNav({ locations }: { locations: LocationNavItem[] }) {
  const pathname = usePathname();

  return (
    <>
      <SidebarGroup>
        <SidebarGroupLabel>Locations</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {locations.map((location) => {
              const href = `/locations/${location.id}`;
              const ordersHref = `${href}/orders`;
              const menuHref = `${href}/menu`;
              const salesHref = `${href}/sales`;
              const customersHref = `${href}/customers`;
              const settingsHref = `${href}/settings`;
              return (
                <SidebarMenuItem key={location.id}>
                  <SidebarMenuButton isActive={pathname === href} render={<Link href={href} />}>
                    <StoreIcon />
                    <span>{location.name}</span>
                  </SidebarMenuButton>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        isActive={pathname === ordersHref}
                        render={<Link href={ordersHref} />}
                      >
                        <ShoppingBagIcon />
                        <span>Takeout orders</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        isActive={pathname === menuHref}
                        render={<Link href={menuHref} />}
                      >
                        <UtensilsCrossedIcon />
                        <span>Menu</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        isActive={pathname === salesHref}
                        render={<Link href={salesHref} />}
                      >
                        <TrendingUpIcon />
                        <span>Sales</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        isActive={pathname === customersHref}
                        render={<Link href={customersHref} />}
                      >
                        <UsersIcon />
                        <span>Customers</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        isActive={pathname === settingsHref}
                        render={<Link href={settingsHref} />}
                      >
                        <SettingsIcon />
                        <span>Settings</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      <SidebarGroup className="mt-auto">
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={pathname === "/billing"} render={<Link href="/billing" />}>
                <CreditCardIcon />
                <span>Billing</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </>
  );
}
