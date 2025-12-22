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
  ChevronRight,
  DollarSign // Import DollarSign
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // State for mobile menu

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const balance = balanceData?.balance ? (balanceData.balance / 100) : 0;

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
              <span className="text-lg font-bold text-primary font-mono">R$ {balance.toFixed(2)}</span>
            </div>
            {/* Mobile balance simplified */}
            <div className="md:hidden flex items-center gap-2 bg-card/50 px-3 py-1.5 rounded-full border border-primary/20">
              <Wallet className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-primary font-mono">R$ {typeof balance === 'number' ? balance.toFixed(2) : balance}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-b-2 border-primary/50 shadow-[0_4px_20px_rgba(255,215,0,0.3)]">
        <div className="flex items-center justify-between px-4 h-16">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Menu className="w-6 h-6 text-white" />
          </button>

          <h1 className="text-xl font-display font-bold gold-gradient-text drop-shadow-[0_0_15px_rgba(255,215,0,1)]">
            ROLETA 2026
          </h1>

          <div className="flex items-center gap-2 bg-black/80 backdrop-blur-sm px-3 py-2 rounded-full border-2 border-[#FFD700]/70 shadow-[0_0_15px_rgba(255,215,0,0.5)]">
            <DollarSign className="w-4 h-4 text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,1)]" />
            <span className="font-bold text-sm text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">R$ {typeof balance === 'number' ? balance.toFixed(2) : balance}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main 
        className={cn(
          "flex-1 py-6 lg:py-0 animate-in fade-in duration-500 transition-all duration-300 flex justify-center items-center",
          sidebarCollapsed ? "lg:ml-16" : "lg:ml-64"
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

      {/* Desktop Sidebar / Navigation - Only visible on desktop */}
      <div className={cn(
        "hidden lg:block fixed left-0 top-16 bottom-0 border-r border-white/10 bg-card/30 backdrop-blur-sm transition-all duration-300",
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

      {/* Mobile Sidebar */}
      <div
        className={cn(
          "lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-md transition-opacity",
          mobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setMobileMenuOpen(false)}
      >
        <nav
          className={cn(
            "fixed left-0 top-0 bottom-0 w-72 bg-gradient-to-b from-black/95 via-black/90 to-black/95 backdrop-blur-xl border-r-2 border-primary/30 transform transition-transform shadow-[0_0_30px_rgba(255,215,0,0.2)]",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6">
            <h2 className="text-2xl font-display font-bold gold-gradient-text mb-8 drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]">
              MENU
            </h2>
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <div 
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                      location === item.href 
                        ? "bg-primary/20 text-primary border border-primary/20" 
                        : "hover:bg-white/10 text-white/90 hover:text-white"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                </Link>
              ))}
              <div 
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-destructive hover:bg-destructive/10 transition-colors cursor-pointer mt-4"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-medium">Sair</span>
              </div>
            </nav>
          </div>
        </nav>
      </div>
    </div>
  );
}