import { Link, useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-auth";
import { useBalance } from "@/hooks/use-game";
import { 
  Gamepad2, 
  Wallet, 
  Users, 
  ShieldCheck, 
  LogOut, 
  Menu,
  X,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import dashboardBg from "@assets/gemini-image-2_Create_a_highly_detailed_desktop_dashboard_UI_b_1766389257758.jpg";
import mobileBg from "@assets/gemini-image-2_Create_a_highly_detailed_desktop_dashboard_UI_b_1766389472929.jpg";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser();
  const { data: balanceData } = useBalance();
  const { mutate: logout } = useLogout();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const balance = balanceData?.balance ? (balanceData.balance / 100).toFixed(2) : "0.00";

  const navItems = [
    { href: "/dashboard", label: "Jogar", icon: Gamepad2 },
    { href: "/wallet", label: "Carteira", icon: Wallet },
    { href: "/referrals", label: "Indique", icon: Users },
    ...(user?.isAdmin ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[80%] max-w-[300px] bg-card border-r-white/10">
                <div className="flex flex-col gap-8 mt-8">
                  <div className="text-2xl font-display font-bold gold-gradient-text px-4">
                    ROLETA 2026
                  </div>
                  <nav className="flex flex-col gap-2">
                    {navItems.map((item) => (
                      <Link key={item.href} href={item.href}>
                        <div 
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                            location === item.href 
                              ? "bg-primary/20 text-primary border border-primary/20" 
                              : "hover:bg-accent/10 text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <item.icon className="w-5 h-5" />
                          <span className="font-medium">{item.label}</span>
                        </div>
                      </Link>
                    ))}
                    <div 
                      onClick={() => logout()}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg text-destructive hover:bg-destructive/10 transition-colors cursor-pointer mt-4"
                    >
                      <LogOut className="w-5 h-5" />
                      <span className="font-medium">Sair</span>
                    </div>
                  </nav>
                </div>
              </SheetContent>
            </Sheet>

            <Link href="/dashboard" className="hidden md:block">
              <span className="text-2xl font-display font-bold gold-gradient-text cursor-pointer">
                ROLETA 2026
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-1 bg-card/50 px-4 py-1.5 rounded-full border border-white/10">
              <span className="text-sm text-muted-foreground">Saldo:</span>
              <span className="text-lg font-bold text-primary font-mono">R$ {balance}</span>
            </div>
            {/* Mobile balance simplified */}
            <div className="md:hidden flex items-center gap-1 bg-card/50 px-3 py-1 rounded-full border border-primary/20">
              <span className="text-sm font-bold text-primary font-mono">R$ {balance}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main 
        className={cn(
          "flex-1 py-6 md:py-0 animate-in fade-in duration-500 transition-all duration-300 flex justify-center items-center",
          sidebarCollapsed ? "md:ml-16" : "md:ml-64"
        )}
        style={{
          backgroundImage: `url(${isMobile ? mobileBg : dashboardBg})`,
          backgroundSize: isMobile ? 'cover' : '150%',
          backgroundPosition: 'center',
        }}
      >
        <div className="w-full max-w-7xl px-4">
          {children}
        </div>
      </main>

      {/* Desktop Sidebar / Navigation - Hidden on mobile, handled by Sheet */}
      <div className={cn(
        "hidden md:block fixed left-0 top-16 bottom-0 border-r border-white/10 bg-card/30 backdrop-blur-sm transition-all duration-300",
        sidebarCollapsed ? "w-16" : "w-64"
      )}>
        {/* Collapse Toggle Button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute -right-3 top-4 z-10 h-6 w-6 rounded-full border border-white/10 bg-card"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          data-testid="button-toggle-sidebar"
        >
          {sidebarCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </Button>

        <nav className="flex flex-col gap-2 h-full p-4">
           {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <div className={cn(
                  "flex items-center gap-3 rounded-lg transition-all duration-200 cursor-pointer",
                  sidebarCollapsed ? "px-2 py-3 justify-center" : "px-4 py-3",
                  location === item.href 
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                    : "hover:bg-white/5 text-muted-foreground hover:text-foreground"
                )}>
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
                </div>
              </Link>
            ))}
            <div className="mt-auto">
              <Button 
                variant="ghost" 
                size={sidebarCollapsed ? "icon" : "default"}
                className={cn(
                  "text-destructive hover:text-destructive hover:bg-destructive/10",
                  sidebarCollapsed ? "" : "w-full justify-start gap-3"
                )}
                onClick={() => logout()}
              >
                <LogOut className="w-5 h-5" />
                {!sidebarCollapsed && "Sair"}
              </Button>
            </div>
        </nav>
      </div>
    </div>
  );
}
