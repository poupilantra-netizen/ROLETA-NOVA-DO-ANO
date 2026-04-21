import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { CanvasWheel } from "@/components/canvas-wheel";
import { NotificationBanner } from "@/components/notification-banner";
import { useSpin, useBalance, useClaimPrize, useUser } from "@/hooks/use-game";
import { useRegister, useLogin } from "@/hooks/use-auth";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import Confetti from "react-confetti";
import { useWindowSize } from "@/hooks/use-window-size";
import { Trophy, Loader2, Frown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import carnivalBg from "@assets/download_1776737730788.jpg";
import carnivalBgMobile from "@assets/download_1776737730788.jpg";
import desktopBgImg from "@assets/gemini-image-2_a_highly_detailed_and_lush_3D_render_of_a_vibra_1776747031093.jpg";
import registerCardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766473690026.jpg";
import registerButtonImg from "@assets/gemini-2.5-flash-image_quero_um_botão_parecido_com_esse_fundo__1766473459115.png";
import spinButtonImg from "@assets/ChatGPT_Image_20_de_abr._de_2026,_22_45_30_(1)_1776736029706.png";
import bet3ButtonImg from "@assets/ChatGPT_Image_20_de_abr._de_2026,_22_45_30_(2)_1776736029705.png";
import bet5ButtonImg from "@assets/ChatGPT_Image_20_de_abr._de_2026,_22_45_30_(3)_1776736029706.png";
import { WHEEL_ITEMS_SMALL, WHEEL_ITEMS_BIG } from "@shared/wheel-config";

// 🔧 FUNÇÃO HELPER PARA GARANTIR QUE ÂNGULOS SÃO NÚMEROS
function parseAngle(angle: any): number | null {
  if (angle === null || angle === undefined || angle === "N/A") return null;
  if (typeof angle === "number") return angle;
  if (typeof angle === "string") {
    // Remove "°" se houver
    const cleaned = angle.replace("°", "").trim();
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
  }
  return null;
}

export default function Dashboard() {
  const { data: user } = useUser();
  const { data: balance } = useBalance();
  const { mutate: spin } = useSpin();
  const { mutate: claimPrize } = useClaimPrize();
  const { mutate: register, isPending: isRegisterPending } = useRegister();
  const { mutate: login, isPending: isLoginPending } = useLogin();
  const [, navigate] = useLocation();
  const [activeWheel, setActiveWheel] = useState<"small" | "big">("small");
  const [betAmount, setBetAmount] = useState(300);

  useEffect(() => {
    if (betAmount !== 300 && betAmount !== 1000) {
      setBetAmount(300);
    }
  }, [activeWheel]);

  const [isSpinning, setIsSpinning] = useState(false);
  const [prizeResult, setPrizeResult] = useState<{
    label: string;
    payout: number;
    angle: number;
    innerPrize?: string;
    innerPayout?: number;
    innerAngle?: number;
    outerPrize?: string | null;
    outerPayout?: number;
    outerAngle?: number | null;
    spinBoth?: boolean;
  } | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const { width, height } = useWindowSize();
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [bgLoaded, setBgLoaded] = useState(false);

  // Preload background images
  useEffect(() => {
    const preloadImages = [carnivalBg, carnivalBgMobile];
    let loadedCount = 0;
    
    preloadImages.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        loadedCount++;
        if (loadedCount >= preloadImages.length) {
          setBgLoaded(true);
        }
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount >= preloadImages.length) {
          setBgLoaded(true);
        }
      };
      img.src = src;
    });
    
    // Fallback: show background after 500ms even if not fully loaded
    const timeout = setTimeout(() => setBgLoaded(true), 500);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const registerForm = useForm<z.infer<typeof insertUserSchema>>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: { username: "", password: "", phone: "", referredBy: "" },
  });

  const loginForm = useForm<
    Pick<z.infer<typeof insertUserSchema>, "username" | "password">
  >({
    resolver: zodResolver(
      insertUserSchema.pick({ username: true, password: true }),
    ),
    defaultValues: { username: "", password: "" },
  });

  function onRegister(data: z.infer<typeof insertUserSchema>) {
    register(data, {
      onSuccess: () => setShowAuthModal(false),
    });
  }

  function onLogin(
    data: Pick<z.infer<typeof insertUserSchema>, "username" | "password">,
  ) {
    login(data);
  }

  const handleSpin = async () => {
    if (isSpinning) return;

    if (!user) {
      navigate("/auth");
      return;
    }

    try {
      console.log("🎰 [Dashboard] Iniciando spin...");
      setIsSpinning(true);
      setPrizeResult(null);
      setShowWinModal(false);

      spin(
        { wheelType: activeWheel, betAmount },
        {
          onSuccess: (result: any) => {
            console.log("🎰 [Dashboard] ✅ Resultado RAW do backend:", result);

            // 🔧 CONVERSÃO GARANTIDA DE ÂNGULOS
            const innerAngle = parseAngle(result.innerAngle);
            const outerAngle = parseAngle(result.outerAngle);
            const targetAngle = parseAngle(result.targetAngle);

            console.log("🎰 [Dashboard] 🔧 Ângulos convertidos:", {
              innerAngle,
              outerAngle,
              targetAngle,
            });

            // ESTRUTURA GARANTIDA COM NÚMEROS
            const newPrizeResult = {
              label: result.prizeLabel || result.innerPrize || "NADA",
              payout: result.totalPayout || result.payout || 0,
              angle: outerAngle || targetAngle || innerAngle || 0,
              innerPrize: result.innerPrize,
              innerPayout: result.innerPayout || 0,
              innerAngle: innerAngle!,
              outerPrize: result.outerPrize,
              outerPayout: result.outerPayout || 0,
              outerAngle: outerAngle,
              spinBoth: result.spinBoth || false,
            };

            console.log(
              "🎰 [Dashboard] ✅ Prize result final:",
              newPrizeResult,
            );
            setPrizeResult(newPrizeResult);

            setTimeout(() => {
              console.log(
                "🎰 [Dashboard] ⏰ Animação completa, mostrando modal",
              );
              setIsSpinning(false);
              setShowWinModal(true);
            }, 6300);
          },
          onError: (error: any) => {
            console.error("❌ [Dashboard] Erro no spin:", error);
            setIsSpinning(false);
            alert(error.message || "Failed to spin");
          },
        },
      );
    } catch (error: any) {
      console.error("❌ [Dashboard] Erro catch:", error);
      setIsSpinning(false);
      alert(error.message || "Failed to spin");
    }
  };

  const handleClaimPrize = async () => {
    if (!prizeResult) return;

    try {
      await claimPrize(prizeResult.payout);
      setShowWinModal(false);
      setPrizeResult(null);
    } catch (error) {
      alert("Failed to claim prize");
    }
  };

  // Só é "NADA" se ambos os prêmios forem NADA (quando spinBoth)
  // Ou se for só a roleta interna e ela der NADA
  const isNada = prizeResult?.spinBoth
    ? (prizeResult?.innerPrize === "NADA" && prizeResult?.outerPrize === "NADA")
    : (prizeResult?.label === "NADA" || prizeResult?.innerPrize === "NADA");
  const items = activeWheel === "big" ? WHEEL_ITEMS_BIG : WHEEL_ITEMS_SMALL;

  // ============================================
  // 🎯 LÓGICA CRÍTICA - PROPS PARA AS ROLETAS
  // ============================================
  const shouldShowResult = !!prizeResult && !showWinModal;

  // Props para roleta EXTERNA (só gira no R$10)
  const outerSpinning = shouldShowResult && prizeResult?.spinBoth === true;
  const outerTargetAngle =
    prizeResult?.spinBoth && prizeResult?.outerAngle != null
      ? prizeResult.outerAngle
      : null;

  // Props para roleta INTERNA (sempre gira)
  const innerSpinning = shouldShowResult;
  const innerTargetAngle =
    prizeResult?.innerAngle != null ? prizeResult.innerAngle : null;

  // Log de debug
  useEffect(() => {
    if (prizeResult) {
      console.log("🎰 [Dashboard] 🎯 Props finais para CanvasWheel:", {
        outerSpinning,
        outerTargetAngle,
        innerSpinning,
        innerTargetAngle,
        spinBoth: prizeResult.spinBoth,
        tipos: {
          outerTargetAngle: typeof outerTargetAngle,
          innerTargetAngle: typeof innerTargetAngle,
        },
      });
    }
  }, [
    prizeResult,
    outerSpinning,
    outerTargetAngle,
    innerSpinning,
    innerTargetAngle,
  ]);

  return (
    <Layout>
      <NotificationBanner />
      {showWinModal && !isNada && (
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
        />
      )}

      {/* Desktop Layout */}
      <div className="hidden lg:flex items-center justify-center min-h-[calc(100vh-4rem)] relative z-16 px-6 xl:px-12 py-4 gap-6 xl:gap-10">

        {/* Left panel: balance + buttons */}
        <div className="flex flex-col items-center gap-4 z-30 flex-shrink-0">

          {/* Balance card */}
          {user && (
            <div className="bg-black/50 backdrop-blur-md border border-yellow-500/40 rounded-2xl px-6 py-3 text-center shadow-xl">
              <p className="text-white/60 text-xs uppercase tracking-widest mb-0.5">Seu Saldo</p>
              <p className="text-yellow-400 font-bold text-2xl xl:text-3xl font-mono">
                R$ {((balance?.balance ?? 0) / 100).toFixed(2)}
              </p>
            </div>
          )}

          {/* Spin button */}
          <button
            onClick={handleSpin}
            disabled={isSpinning || shouldShowResult}
            className={`w-[260px] xl:w-[300px] relative transition-all duration-200 hover:scale-[1.04] active:scale-[0.96] disabled:opacity-60 disabled:cursor-not-allowed drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] ${!isSpinning && !shouldShowResult ? "animate-heartbeat" : ""}`}
            data-testid="button-spin-desktop"
          >
            <img src={spinButtonImg} alt="Girar Agora" className="w-full h-auto" />
          </button>

          {/* Bet buttons */}
          <div className="flex gap-3 items-center">
            <button
              data-testid="button-bet-300"
              className={`w-[130px] xl:w-[150px] transition-all duration-200 hover:scale-[1.05] active:scale-[0.96] drop-shadow-[0_6px_16px_rgba(0,0,0,0.7)] ${betAmount === 300 ? "scale-110 drop-shadow-[0_0_20px_rgba(255,215,0,0.9)]" : ""}`}
              onClick={() => setBetAmount(300)}
            >
              <img src={bet3ButtonImg} alt="R$ 3" className="w-full h-auto" />
            </button>
            <button
              data-testid="button-bet-500"
              className={`w-[130px] xl:w-[150px] transition-all duration-200 hover:scale-[1.05] active:scale-[0.96] drop-shadow-[0_6px_16px_rgba(0,0,0,0.7)] ${betAmount === 500 ? "scale-110 drop-shadow-[0_0_20px_rgba(255,215,0,0.9)]" : ""}`}
              onClick={() => setBetAmount(500)}
            >
              <img src={bet5ButtonImg} alt="R$ 5" className="w-full h-auto" />
            </button>
          </div>

          {/* Login button for non-authenticated desktop users */}
          {!user && (
            <Link href="/auth">
              <Button
                data-testid="button-login-desktop"
                variant="casino"
                className="px-8 py-3 font-bold text-base rounded-xl hover:scale-105 active:scale-95 transition-all shadow-lg"
              >
                ENTRAR / CADASTRAR
              </Button>
            </Link>
          )}
        </div>

        {/* Wheel */}
        <div className="flex flex-col items-center flex-shrink-0 z-30">
          {isDesktop && (
            <CanvasWheel
              items={items}
              onSpin={handleSpin}
              spinning={outerSpinning}
              targetAngle={outerTargetAngle}
              wheelType={activeWheel}
              isActive={true}
              innerSpinning={innerSpinning}
              innerTargetAngle={innerTargetAngle}
              spinBoth={prizeResult?.spinBoth ?? false}
            />
          )}
        </div>
      </div>

      {/* Background images - preloaded with fade-in transition */}
      {/* Desktop (lg+): new prizes background */}
      <div
        className={`hidden lg:block fixed inset-0 z-0 pointer-events-none transition-opacity duration-500 ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}
        style={{
          backgroundImage: `url(${desktopBgImg})`,
          backgroundSize: "cover",
          backgroundPosition: "center center",
          backgroundRepeat: "no-repeat",
        }}
      />
      {/* Dark overlay for desktop readability */}
      <div className="hidden lg:block fixed inset-0 z-[1] pointer-events-none bg-black/45" />
      {/* Tablet (md–lg): carnival background */}
      <div
        className={`hidden md:block lg:hidden fixed inset-0 z-0 pointer-events-none transition-opacity duration-300 ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}
        style={{
          backgroundImage: `url(${carnivalBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
      <div
        className={`md:hidden fixed inset-0 z-0 pointer-events-none transition-opacity duration-300 overflow-hidden ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}
        style={{ backgroundColor: "#001c3c" }}
      >
        <img
          src={carnivalBgMobile}
          alt=""
          style={{
            position: "absolute",
            top: "0",
            left: "0",
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center top",
          }}
        />
      </div>
      {/* Fallback background color while loading */}
      <div 
        className="fixed inset-0 z-[-1] pointer-events-none"
        style={{ backgroundColor: "#1a0a2e" }}
      />

      {/* Auth Buttons - Mobile */}
      <div
        className="lg:hidden fixed bottom-14 left-2 z-[60] flex gap-2"
        style={{ visibility: user ? "hidden" : "visible" }}
      >
        <Link href="/auth">
          <Button
            data-testid="button-login-corner"
            variant="casino"
            className="h-9 sm:h-10 px-4 sm:px-5 font-bold text-xs sm:text-sm rounded-lg hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg"
          >
            LOGIN
          </Button>
        </Link>
      </div>

      {/* Action Buttons - Mobile - positioned in the mobile layout container */}

      {/* Mobile Layout - wheel only */}
      <div className="lg:hidden fixed inset-0 flex flex-col items-center justify-center z-10 px-2 sm:px-4 pt-14 sm:pt-16 pb-[120px] overflow-hidden touch-none">
        {!isDesktop && (
          <div className="relative flex items-center justify-center flex-shrink-0 z-[60] -mt-4">
            <CanvasWheel
              items={items}
              onSpin={handleSpin}
              spinning={outerSpinning}
              targetAngle={outerTargetAngle}
              wheelType={activeWheel}
              isActive={true}
              innerSpinning={innerSpinning}
              innerTargetAngle={innerTargetAngle}
              spinBoth={prizeResult?.spinBoth ?? false}
            />
          </div>
        )}
      </div>

      {/* Buttons fixed above footer nav */}
      <div className={`lg:hidden fixed bottom-[100px] left-0 right-0 z-[70] ${showWinModal ? 'hidden' : ''}`}>
        {/* Glowing backdrop behind buttons */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 90% 120% at 50% 80%, rgba(0,80,180,0.55) 0%, rgba(0,30,80,0.45) 55%, transparent 100%)',
            filter: 'blur(2px)',
          }}
        />
        <div className="relative flex items-start justify-center gap-1 py-2 px-2 w-full">
          <button
            data-testid="button-bet-300-mobile"
            className={`transition-all duration-200 active:scale-[0.96] drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)] ${betAmount === 300 ? "scale-105 drop-shadow-[0_0_18px_rgba(255,215,0,0.95)]" : ""}`}
            style={{ width: '27%', maxWidth: '120px' }}
            onClick={() => setBetAmount(300)}
          >
            <img src={bet3ButtonImg} alt="R$ 3" className="w-full h-auto" />
          </button>

          <button
            onClick={handleSpin}
            disabled={isSpinning || shouldShowResult}
            className="relative transition-all duration-200 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed drop-shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
            style={{ width: '46%', maxWidth: '200px', marginTop: '18px' }}
            data-testid="button-spin-mobile"
          >
            <img
              src={spinButtonImg}
              alt="Girar Agora"
              className={`w-full h-auto ${!isSpinning && !shouldShowResult ? "animate-heartbeat" : ""}`}
            />
          </button>

          <button
            data-testid="button-bet-500-mobile"
            className={`transition-all duration-200 active:scale-[0.96] drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)] ${betAmount === 500 ? "scale-105 drop-shadow-[0_0_18px_rgba(255,215,0,0.95)]" : ""}`}
            style={{ width: '27%', maxWidth: '120px' }}
            onClick={() => setBetAmount(500)}
          >
            <img src={bet5ButtonImg} alt="R$ 5" className="w-full h-auto" />
          </button>
        </div>
      </div>

      {/* Modal de Resultado - Código igual ao anterior... */}
      <Dialog
        open={showWinModal}
        onOpenChange={(open) => {
          if (!open) handleClaimPrize();
        }}
      >
        <DialogContent className="border-2 border-primary/50 bg-card/95 backdrop-blur-xl sm:max-w-md text-center">
          {isNada ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-3xl font-display text-red-400 text-center py-4">
                  QUE PENA! 😔
                </DialogTitle>
                <VisuallyHidden>
                  <DialogDescription>
                    Você não ganhou prêmio desta vez
                  </DialogDescription>
                </VisuallyHidden>
              </DialogHeader>
              <div className="py-6 flex flex-col items-center gap-4">
                <Frown className="w-24 h-24 text-red-400 opacity-80" />
                <div className="text-xl text-white/80">
                  Desta vez não foi!
                  <div className="text-2xl font-bold mt-2 text-red-400">
                    {prizeResult?.innerPrize || prizeResult?.label}
                  </div>
                  <p className="text-sm text-white/60 mt-2">
                    Tente novamente! 🍀
                  </p>
                </div>
              </div>
              <div className="flex justify-center pb-4">
                <Button
                  onClick={handleClaimPrize}
                  className="w-full"
                  size="lg"
                  variant="outline"
                >
                  Tentar Outra Vez
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="text-3xl font-display gold-gradient-text text-center py-4">
                  {prizeResult?.spinBoth
                    ? "DUPLA VITÓRIA! 🎉🎉"
                    : "PARABÉNS! 🎉"}
                </DialogTitle>
                <VisuallyHidden>
                  <DialogDescription>
                    Você ganhou um prêmio na roleta
                  </DialogDescription>
                </VisuallyHidden>
              </DialogHeader>
              <div className="py-6 flex flex-col items-center gap-4">
                <Trophy className="w-24 h-24 text-primary animate-bounce" />
                {prizeResult?.spinBoth ? (
                  <div className="text-xl text-center">
                    {/* Prêmio Físico (roleta externa) */}
                    {prizeResult?.outerPrize && prizeResult?.outerPrize !== "NADA" && (
                      <div className="mb-4">
                        <span className="text-white/70">Prêmio Físico:</span>
                        <div className="text-3xl font-bold text-yellow-400">
                          {prizeResult?.outerPrize}
                        </div>
                      </div>
                    )}
                    {/* Separador + se ambos os prêmios são válidos */}
                    {prizeResult?.outerPrize && prizeResult?.outerPrize !== "NADA" && 
                     prizeResult?.innerPrize && prizeResult?.innerPrize !== "NADA" && (
                      <div className="mb-2">
                        <span className="text-white/70">+</span>
                      </div>
                    )}
                    {/* Prêmio em Dinheiro (roleta interna) */}
                    {prizeResult?.innerPrize && prizeResult?.innerPrize !== "NADA" && (
                      <div>
                        <span className="text-white/70">Dinheiro:</span>
                        <div className="text-3xl font-bold text-green-400">
                          {prizeResult?.innerPrize}
                        </div>
                      </div>
                    )}
                    {/* Só mostra total se houver payout */}
                    {(prizeResult?.payout || 0) > 0 && (
                      <div className="mt-4 pt-4 border-t border-white/20">
                        <span className="text-white/70">Total em dinheiro:</span>
                        <div className="text-2xl font-bold text-white">
                          R$ {((prizeResult?.payout || 0) / 100).toFixed(2)}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xl">
                    Você ganhou:
                    <div className="text-4xl font-bold mt-2 text-white">
                      {prizeResult?.innerPrize || prizeResult?.label}
                    </div>
                    {prizeResult?.payout > 0 && (
                      <div className="text-2xl font-bold mt-2 text-green-400">
                        R$ {((prizeResult?.payout || 0) / 100).toFixed(2)}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex justify-center pb-4">
                <Button
                  onClick={handleClaimPrize}
                  className="w-full"
                  size="lg"
                  variant="casino"
                >
                  Resgatar Prêmio
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Auth Modal - igual ao original */}
      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        {/* ... */}
      </Dialog>
    </Layout>
  );
}
