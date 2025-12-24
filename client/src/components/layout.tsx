import { Link, useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-auth";
import { useBalance } from "@/hooks/use-game";
import { 
  Gamepad2, 
  Wallet, 
  Users, 
  ShieldCheck, 
  LogOut, 
  DollarSign,
  ArrowDownToLine
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser();
  const { data: balanceData } = useBalance();
  const { mutate: logout } = useLogout();
  const [location] = useLocation();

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
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-b-2 border-primary/50 shadow-[0_4px_20px_rgba(255,215,0,0.3)]">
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
      <header className="hidden lg:block fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/95 via-black/80 to-transparent backdrop-blur-sm">
        <div className="flex items-center justify-between px-6 xl:px-12 h-16">
          {/* Logo */}
          <Link href="/dashboard">
            <h1 className="text-2xl xl:text-3xl font-display font-black tracking-tight cursor-pointer gold-gradient-text drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] hover:drop-shadow-[0_0_30px_rgba(255,215,0,1)] transition-all">
              ROLETA 2026
            </h1>
          </Link>

          {/* Center Navigation */}
          <nav className="flex items-center gap-2">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    "h-10 px-4 text-sm font-medium rounded-lg transition-all",
                    location === item.href 
                      ? "bg-[#C9A962]/20 text-[#C9A962] border border-[#C9A962]/40" 
                      : "text-white/70 hover:text-white hover:bg-white/10"
                  )}
                >
                  <item.icon className="w-4 h-4 mr-2" />
                  {item.label}
                </Button>
              </Link>
            ))}
          </nav>

          {/* Right Side - Balance, Deposit, Logout */}
          <div className="flex items-center gap-3">
            {/* Balance */}
            <div className="flex items-center gap-2 bg-[#1a365d]/80 backdrop-blur-sm px-4 py-2 rounded-xl border border-[#C9A962]/30">
              <span className="text-sm text-white/60">Saldo:</span>
              <span className="text-lg font-bold text-[#C9A962] font-mono">R$ {balance.toFixed(2)}</span>
            </div>

            {user ? (
              <>
                {/* Deposit Button */}
                <Link href="/wallet">
                  <Button 
                    variant="casino" 
                    className="h-10 px-5 font-bold"
                    data-testid="button-deposit-desktop"
                  >
                    <Wallet className="w-4 h-4 mr-2" />
                    Depositar
                  </Button>
                </Link>

                {/* Withdraw Button */}
                <Link href="/wallet?tab=withdraw">
                  <Button 
                    variant="outline" 
                    className="h-10 px-5 font-bold border-green-500/50 text-green-400 hover:bg-green-500/10 hover:text-green-300"
                    data-testid="button-withdraw-desktop"
                  >
                    <ArrowDownToLine className="w-4 h-4 mr-2" />
                    Sacar
                  </Button>
                </Link>

                {/* Logout Button */}
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-10 w-10 text-white/60 hover:text-red-400 hover:bg-red-500/10"
                  onClick={() => logout()}
                  data-testid="button-logout-desktop"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </>
            ) : (
              <Link href="/auth">
                <Button variant="casino" className="h-10 px-5 font-bold">
                  Entrar
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main 
        className={cn(
          "flex-1 animate-in fade-in duration-500 transition-all duration-300 flex justify-center items-center",
          "pt-14 pb-16 lg:pt-16 lg:pb-0"
        )}
      >
        <div className="w-full max-w-7xl px-2 lg:px-4">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation - Always show */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-t-2 border-primary/50 shadow-[0_-4px_20px_rgba(255,215,0,0.3)]">
        <div className="flex items-center justify-around h-14">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div 
                className={cn(
                  "flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg transition-all",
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
          {user ? (
            <div 
              onClick={() => logout()}
              className="flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg text-red-500 cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-[10px] font-medium">Sair</span>
            </div>
          ) : (
            <Link href="/auth">
              <div className="flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg text-primary cursor-pointer">
                <LogOut className="w-5 h-5" />
                <span className="text-[10px] font-medium">Entrar</span>
              </div>
            </Link>
          )}
        </div>
      </nav>

    </div>
  );
}
