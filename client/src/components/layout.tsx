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
  ArrowDownToLine,
  Crown,
  UserCircle
} from "lucide-react";
import { SiTelegram } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser();
  const { data: balanceData } = useBalance();
  const { mutate: logout } = useLogout();
  const [location] = useLocation();

  // Para usuários DEMO, a API já retorna balanceDemo no campo balance
  const balance = balanceData?.balance ? (balanceData.balance / 100) : 0;

  const navItems = [
    { href: "/dashboard", label: "Jogar", icon: Gamepad2 },
    { href: "/wallet", label: "Carteira", icon: Wallet },
    { href: "/referrals", label: "Indique", icon: Users },
    { href: "/profile", label: "Perfil", icon: UserCircle },
    ...(user?.role === "manager" ? [{ href: "/manager", label: "Gerente", icon: Crown }] : []),
    ...(user?.isAdmin ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-[#0a1628] via-[#0f1d32] to-[#0a1628] backdrop-blur-xl border-b border-[#C9A962]/40 shadow-[0_4px_30px_rgba(201,169,98,0.15)]">
        <div className="flex items-center justify-between px-3 sm:px-4 h-14 sm:h-16">
          {/* Logo with glow effect */}
          <Link href="/dashboard">
            <h1 className="text-base sm:text-lg font-display font-black tracking-wide gold-gradient-text drop-shadow-[0_0_12px_rgba(255,215,0,0.8)] cursor-pointer">
              ROLETA 2026
            </h1>
          </Link>

          {/* Balance pill */}
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-[#1a365d]/90 to-[#0f1d32]/90 backdrop-blur-sm px-3 py-1.5 rounded-full border border-[#C9A962]/50 shadow-[0_0_20px_rgba(201,169,98,0.3)]">
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C9A962]" />
            <span className="font-bold text-xs sm:text-sm text-[#C9A962] font-mono">R$ {balance.toFixed(2)}</span>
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
          "pt-12 sm:pt-14 pb-14 sm:pb-16 lg:pt-16 lg:pb-0"
        )}
      >
        <div className="w-full max-w-7xl px-1 sm:px-2 lg:px-4">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation - Carnival Theme */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 overflow-hidden">
        {/* Carnival gradient background with sparkle effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#8B0000] via-[#1a0a2e] to-[#006400] opacity-95" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        
        {/* Gold border on top */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FFD700] to-transparent shadow-[0_0_10px_#FFD700]" />
        
        {/* Navigation items */}
        <div className="relative flex items-center justify-around h-14 sm:h-16 safe-area-inset-bottom px-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div 
                  className={cn(
                    "flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1.5 rounded-xl transition-all duration-300 relative",
                    isActive 
                      ? "scale-110" 
                      : "hover:scale-105 active:scale-95"
                  )}
                >
                  {/* Glow effect for active item */}
                  {isActive && (
                    <div className="absolute inset-0 bg-gradient-to-t from-[#FFD700]/30 to-transparent rounded-xl blur-sm" />
                  )}
                  
                  <div className={cn(
                    "relative p-2 rounded-full transition-all duration-300",
                    isActive 
                      ? "bg-gradient-to-br from-[#FFD700] via-[#FFA500] to-[#FF6B00] shadow-[0_0_15px_rgba(255,215,0,0.6)]" 
                      : "bg-white/10 backdrop-blur-sm"
                  )}>
                    <item.icon className={cn(
                      "w-5 h-5 transition-all",
                      isActive 
                        ? "text-[#1a0a2e] drop-shadow-lg" 
                        : "text-white/70"
                    )} />
                  </div>
                  
                  <span className={cn(
                    "text-[9px] sm:text-[10px] font-bold tracking-wide transition-all",
                    isActive 
                      ? "text-[#FFD700] drop-shadow-[0_0_4px_rgba(255,215,0,0.8)]" 
                      : "text-white/60"
                  )}>
                    {item.label}
                  </span>
                </div>
              </Link>
            );
          })}
          
          {/* Logout/Login button */}
          {user ? (
            <div 
              onClick={() => logout()}
              className="flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1.5 rounded-xl cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
            >
              <div className="p-2 rounded-full bg-gradient-to-br from-red-500/80 to-red-700/80 backdrop-blur-sm">
                <LogOut className="w-5 h-5 text-white" />
              </div>
              <span className="text-[9px] sm:text-[10px] font-bold text-red-400">Sair</span>
            </div>
          ) : (
            <Link href="/auth">
              <div className="flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1.5 rounded-xl cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95">
                <div className="p-2 rounded-full bg-gradient-to-br from-[#FFD700] via-[#FFA500] to-[#FF6B00] shadow-[0_0_15px_rgba(255,215,0,0.6)]">
                  <LogOut className="w-5 h-5 text-[#1a0a2e]" />
                </div>
                <span className="text-[9px] sm:text-[10px] font-bold text-[#FFD700]">Entrar</span>
              </div>
            </Link>
          )}
        </div>
      </nav>

      {/* Telegram Support Button - Fixed Bottom Right */}
      <a
        href="https://t.me/premiacao2026"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-20 lg:bottom-6 right-4 z-40 flex flex-col items-center gap-0.5 group"
        data-testid="link-telegram-support"
      >
        <div className="w-12 h-12 rounded-full bg-[#0088cc] flex items-center justify-center shadow-lg shadow-[#0088cc]/30 group-hover:scale-110 transition-transform">
          <SiTelegram className="w-6 h-6 text-white" />
        </div>
        <span className="text-[9px] text-white/40 font-medium">Suporte</span>
      </a>

    </div>
  );
}
