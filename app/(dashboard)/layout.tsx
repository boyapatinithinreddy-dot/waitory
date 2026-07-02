import { LogOutIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { logOut } from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: organization }, { data: locations }] = await Promise.all([
    supabase.from("staff_profiles").select("full_name").eq("id", user.id).single(),
    supabase.from("organizations").select("id, name").limit(1).maybeSingle(),
    supabase.from("locations").select("id, name").order("name", { ascending: true }),
  ]);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="gap-3 p-4">
          <Link href="/dashboard" className="font-display flex items-center gap-2 text-lg font-semibold">
            Waitory
          </Link>
          {organization && (
            <p className="text-sidebar-foreground/60 truncate text-xs font-medium tracking-wide uppercase">
              {organization.name}
            </p>
          )}
        </SidebarHeader>
        <SidebarContent>
          <DashboardNav locations={locations ?? []} />
        </SidebarContent>
        <SidebarFooter className="gap-3 p-4">
          <p className="text-sidebar-foreground/60 truncate text-sm">
            {profile?.full_name ?? user.email}
          </p>
          <form action={logOut}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-full justify-start"
            >
              <LogOutIcon />
              Log out
            </Button>
          </form>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="bg-background/80 flex items-center gap-3 border-b px-4 py-3 backdrop-blur-sm md:hidden">
          <SidebarTrigger />
          <span className="font-display font-semibold">Waitory</span>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
