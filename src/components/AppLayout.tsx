import { Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  Database,
  CalendarDays,
  MapPin,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

function buildNavItems(base: string, dashboardUrl: string) {
  return [
    { title: "Dashboard", url: dashboardUrl, icon: LayoutDashboard },
    { title: "Students", url: `${base}/students`, icon: Users },
    { title: "Monthly Dues", url: `${base}/monthly-dues`, icon: CalendarDays },
    { title: "Seat Map", url: `${base}/seat-map`, icon: MapPin },
    { title: "Reports", url: `${base}/reports`, icon: BarChart3 },
    { title: "Backup & Restore", url: `${base}/backup`, icon: Database },
    { title: "Settings", url: `${base}/settings`, icon: Settings },
  ];
}

function AppSidebar({ base, dashboardUrl }: { base: string; dashboardUrl: string }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navItems = buildNavItems(base, dashboardUrl);

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="bg-gradient-to-b from-sidebar to-background border-r border-border">
        <div className="flex items-center gap-3 px-3 py-4">
          <img
            src="/logo.png"
            alt="Library X"
            width={60}
            height={60}
            className="h-[60px] w-[60px] object-contain shrink-0 drop-shadow-[0_0_10px_hsl(var(--neon-green)/0.45)]"
          />
          {!collapsed && (
            <div className="leading-tight">
              <div className="font-cyber text-sm font-bold text-neon-green tracking-wider uppercase">
                Library X
              </div>
              <div className="text-[9px] uppercase tracking-widest text-muted-foreground">
                Study Lab Mgmt
              </div>
            </div>
          )}
        </div>
        <SidebarGroup>
          <SidebarGroupLabel className="text-muted-foreground/60 uppercase text-[10px] tracking-widest font-semibold">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === dashboardUrl}
                      className="hover:bg-primary/5 hover:text-neon-cyan transition-all duration-200 rounded-lg"
                      activeClassName="bg-primary/10 text-neon-green font-semibold border-l-2 border-primary shadow-[0_0_10px_hsl(var(--neon-green)/0.1)]"
                    >
                      <item.icon className="mr-2 h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default function AppLayout() {
  const base = "/saas/subadmin";
  const dashboardUrl = "/saas/subadmin/dashboard";
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar base={base} dashboardUrl={dashboardUrl} />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border bg-card/40 backdrop-blur-md px-4 gap-3 shrink-0 print:hidden">
            <SidebarTrigger className="text-muted-foreground hover:text-neon-cyan transition-colors" />
            <div className="flex-1 flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-neon-green animate-pulse" />
              <h1 className="text-xs font-medium text-muted-foreground tracking-wide uppercase">
                System Online
              </h1>
            </div>
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
