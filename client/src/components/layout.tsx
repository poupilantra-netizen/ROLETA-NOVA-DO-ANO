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
import headerLogoImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_18_27_36_(1)_1769894917709.png";
import jogarButtonImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_19_22_13_(1)_(1)_1769898243294.png";
import carteiraButtonImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_19_26_58_(1)_1769898523027.png";
import indiqueButtonImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_19_31_14_(1)_1769898755412.png";
import perfilButtonImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_19_35_26_(1)_1769898968494.png";
import menuBackgroundImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_19_43_21_(1)_1769899624715.png";
import sairButtonImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_19_55_20_(1)_1769900196492.png";
import suporteButtonImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_20_02_30_(1)_1769900587551.png";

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
  ];

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Mobile Header */}
      <header className={cn(
        "lg:hidden fixed top-0 left-0 right-0 z-50 overflow-hidden",
        location !== "/dashboard" && location !== "/" && "shadow-[0_4px_30px_rgba(201,169,98,0.15)]"
      )}>
        {location !== "/dashboard" && location !== "/" && (
          <img 
            src={menuBackgroundImg} 
            alt="" 
            className="absolute inset-0 w-full h-full object-cover object-center z-0"
          />
        )}
        <div className="flex items-center justify-center px-3 sm:px-4 h-20 sm:h-24 relative z-10">
          {/* Admin button - positioned absolute left (only for admins) */}
          {user?.isAdmin ? (
            <Link href="/admin" className="absolute left-3 sm:left-4">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#C9A962] to-[#8B7355] flex items-center justify-center shadow-lg shadow-[#C9A962]/30 hover:scale-110 transition-transform">
                <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-black" />
              </div>
            </Link>
          ) : (
            <div className="absolute left-3 sm:left-4 w-9 h-9 sm:w-10 sm:h-10" />
          )}

          {/* Logo centered */}
          <Link href="/dashboard">
            <img 
              src={headerLogoImg} 
              alt="Bloquinho da Roleta" 
              className="w-auto object-contain cursor-pointer drop-shadow-[0_0_12px_rgba(255,215,0,0.8)] max-w-[140px] sm:max-w-[180px]"
              style={{ height: 'auto', maxHeight: '56px' }}
            />
          </Link>

          {/* Balance pill - positioned absolute right */}
          <div className="absolute right-2 sm:right-4 flex items-center gap-1 sm:gap-1.5 bg-gradient-to-r from-[#1a365d]/90 to-[#0f1d32]/90 backdrop-blur-sm px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border border-[#C9A962]/50 shadow-[0_0_20px_rgba(201,169,98,0.3)]">
            <DollarSign className="w-3 h-3 sm:w-4 sm:h-4 text-[#C9A962]" />
            <span className="font-bold text-[10px] sm:text-sm text-[#C9A962] font-mono">R$ {balance.toFixed(2)}</span>
          </div>
        </div>
      </header>

      {/* Desktop Header */}
      <header className="hidden lg:block fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/95 via-black/80 to-transparent backdrop-blur-sm">
        <div className="flex items-center justify-between px-6 xl:px-12 h-16">
          {/* Logo */}
          <Link href="/dashboard">
            <img 
              src={headerLogoImg} 
              alt="Bloquinho da Roleta" 
              className="h-12 xl:h-14 w-auto object-contain cursor-pointer drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] hover:drop-shadow-[0_0_30px_rgba(255,215,0,1)] transition-all"
            />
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
          "flex-1 animate-in fade-in duration-500 transition-all duration-300 flex justify-center overflow-y-auto",
          "pt-20 sm:pt-24 pb-14 sm:pb-16 lg:pt-16 lg:pb-0"
        )}
      >
        <div className="w-full max-w-7xl px-1 sm:px-2 lg:px-4">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation - Always show */}
      <nav className={cn(
        "lg:hidden fixed bottom-0 left-0 right-0 z-50 overflow-hidden",
        location !== "/dashboard" && location !== "/" && "shadow-[0_-4px_20px_rgba(0,0,0,0.5)]"
      )}>
        {location !== "/dashboard" && location !== "/" && (
          <img 
            src={menuBackgroundImg} 
            alt="" 
            className="absolute inset-0 w-full h-full object-cover object-center z-0"
          />
        )}
        <div className="flex items-center justify-center gap-1 h-16 sm:h-20 safe-area-inset-bottom px-2 relative z-10">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.href === "/dashboard" ? (
                <div className="relative -mt-2">
                  <img 
                    src={jogarButtonImg} 
                    alt="Jogar" 
                    className={cn(
                      "object-contain transition-transform w-[52px] h-[52px] sm:w-14 sm:h-14",
                      location === item.href && "scale-110 drop-shadow-[0_0_12px_rgba(255,215,0,0.6)]"
                    )}
                  />
                </div>
              ) : item.href === "/wallet" ? (
                <div className="relative -mt-2">
                  <img 
                    src={carteiraButtonImg} 
                    alt="Carteira" 
                    className={cn(
                      "object-contain transition-transform w-[52px] h-[52px] sm:w-14 sm:h-14",
                      location === item.href && "scale-110 drop-shadow-[0_0_12px_rgba(255,215,0,0.6)]"
                    )}
                  />
                </div>
              ) : item.href === "/referrals" ? (
                <div className="relative -mt-2">
                  <img 
                    src={indiqueButtonImg} 
                    alt="Indique" 
                    className={cn(
                      "object-contain transition-transform w-[52px] h-[52px] sm:w-14 sm:h-14",
                      location === item.href && "scale-110 drop-shadow-[0_0_12px_rgba(255,215,0,0.6)]"
                    )}
                  />
                </div>
              ) : item.href === "/profile" ? (
                <div className="relative -mt-2">
                  <img 
                    src={perfilButtonImg} 
                    alt="Perfil" 
                    className={cn(
                      "object-contain transition-transform w-[52px] h-[52px] sm:w-14 sm:h-14",
                      location === item.href && "scale-110 drop-shadow-[0_0_12px_rgba(255,215,0,0.6)]"
                    )}
                  />
                </div>
              ) : (
                <div 
                  className={cn(
                    "flex flex-col items-center gap-0.5 px-2 sm:px-4 py-2 rounded-xl transition-all",
                    location === item.href 
                      ? "text-primary bg-primary/10" 
                      : "text-muted-foreground"
                  )}
                >
                  <item.icon className={cn(
                    "w-6 h-6 sm:w-7 sm:h-7",
                    location === item.href && "drop-shadow-[0_0_4px_rgba(255,215,0,0.5)]"
                  )} />
                  <span className="text-[10px] sm:text-xs font-semibold">{item.label}</span>
                </div>
              )}
            </Link>
          ))}
          {/* Telegram Support Button */}
          <a
            href="https://t.me/premiacao2026"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-all duration-200 hover:scale-105 active:scale-95 -mt-2"
            data-testid="link-telegram-support-nav"
          >
            <img 
              src={suporteButtonImg} 
              alt="Suporte" 
              className="w-[52px] h-[52px] sm:w-14 sm:h-14 object-contain"
            />
          </a>
          {user ? (
            <div 
              onClick={() => logout()}
              className="cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95 -mt-2"
            >
              <img 
                src={sairButtonImg} 
                alt="Sair" 
                className="w-[52px] h-[52px] sm:w-14 sm:h-14 object-contain"
              />
            </div>
          ) : (
            <Link href="/auth">
              <div className="flex flex-col items-center gap-0.5 px-2 sm:px-4 py-2 rounded-xl text-muted-foreground cursor-pointer transition-all active:bg-white/20">
                <LogOut className="w-6 h-6 sm:w-7 sm:h-7" />
                <span className="text-[10px] sm:text-xs font-semibold">Entrar</span>
              </div>
            </Link>
          )}
        </div>
      </nav>

      
    </div>
  );
}
