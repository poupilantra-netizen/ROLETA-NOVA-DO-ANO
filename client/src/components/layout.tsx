import { Link, useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-auth";
import { useBalance } from "@/hooks/use-game";
import { 
  Gamepad2, 
  Wallet, 
  Users, 
  ShieldCheck, 
  LogOut, 
  ChevronLeft,
  ChevronRight,
  DollarSign
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import dashboardBg from "@assets/Lucid_Realism_Create_a_full_illustrated_mobile_background_for__1766444975081.jpg";
import mobileBg from "@assets/gemini-image-2_Create_a_highly_detailed_desktop_dashboard_UI_b_1766389472929.jpg";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser();
  const { data: balanceData } = useBalance();
  const { mutate: logout } = useLogout();
  const [location] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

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
      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-b-2 border-primary/50 shadow-[0_4px_20px_rgba(255,215,0,0.3)]">
        <div className="flex items-center justify-between px-4 h-14">
          <h1 className="text-lg font-display font-bold gold-gradient-text drop-shadow-[0_0_15px_rgba(255,215,0,1)]">
            ROLETA 2026
          </h1>

          <div className="flex items-center gap-2 bg-black/80 backdrop-blur-sm px-3 py-1.5 rounded-full border-2 border-[#FFD700]/70 shadow-[0_0_15px_rgba(255,215,0,0.5)]">
            <DollarSign className="w-4 h-4 text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,1)]" />
            <span className="font-bold text-sm text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">R$ {balance.toFixed(2)}</span>
          </div>
        </div>
      </header>

      {/* Desktop Header */}
      <header className="hidden md:block sticky top-0 z-50 w-full border-b border-white/10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/dashboard">
              <span className="text-2xl font-display font-bold gold-gradient-text cursor-pointer">
                ROLETA 2026
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 bg-card/50 px-4 py-1.5 rounded-full border border-white/10">
              <span className="text-sm text-muted-foreground">Saldo:</span>
              <span className="text-lg font-bold text-primary font-mono">R$ {balance.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main 
        className={cn(
          "flex-1 animate-in fade-in duration-500 transition-all duration-300 flex justify-center items-center",
          "pt-14 pb-16 md:pt-0 md:pb-0",
          sidebarCollapsed ? "md:ml-16" : "md:ml-64"
        )}
        style={{
          backgroundImage: `url(${isMobile ? mobileBg : dashboardBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="w-full max-w-7xl px-2 md:px-4">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-t-2 border-primary/50 shadow-[0_-4px_20px_rgba(255,215,0,0.3)]">
        <div className="flex items-center justify-between h-14 px-2">
          <div className="flex items-center justify-around flex-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <div 
                  className={cn(
                    "flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-all",
                    location === item.href 
                      ? "text-primary" 
                      : "text-white/60"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5",
                    location === item.href && "drop-shadow-[0_0_10px_rgba(255,215,0,1)]"
                  )} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </div>
              </Link>
            ))}
            <div 
              onClick={() => logout()}
              className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-red-500 cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-[10px] font-medium">Sair</span>
            </div>
          </div>
          {/* Deposit Button */}
          <Link href="/wallet">
            <img 
              src="/deposit-button.png" 
              alt="Depositar" 
              className="h-11 w-auto cursor-pointer hover:scale-105 transition-transform"
              data-testid="button-deposit-footer"
            />
          </Link>
        </div>
      </nav>

      {/* Desktop Sidebar / Navigation - Only visible on desktop */}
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
