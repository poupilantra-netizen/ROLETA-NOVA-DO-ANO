import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { CanvasWheel } from "@/components/canvas-wheel";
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
import carnivalBg from "@assets/gemini-image-2_REFAÇA_ESSA_IMAGEM_IDENTICA_A_ESSA-1_1769795658630.jpg";
import carnivalBgMobile from "@assets/gemini-image-2_veja_essa_imagem_quero_algo_parecido_com_isso_p_1773694991898.jpg";
import registerCardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766473690026.jpg";
import registerButtonImg from "@assets/gemini-2.5-flash-image_quero_um_botão_parecido_com_esse_fundo__1766473459115.png";
import spinButtonImg from "@assets/ChatGPT_Image_16_de_mar._de_2026,_17_55_12_(1)_1773694633447.png";
import bet3ButtonImg from "@assets/ChatGPT_Image_16_de_mar._de_2026,_04_31_58_(1)_1773646354627.png";
import bet5ButtonImg from "@assets/ChatGPT_Image_16_de_mar._de_2026,_17_40_35_(1)_1773693677221.png";
import depositButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_59_10_(1)_1769493585277.png";
import withdrawButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_03_03_29_(1)_1769493846335.png";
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
    if (betAmount !== 300 && betAmount !== 500) {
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
      {showWinModal && !isNada && (
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
        />
      )}

      {/* Desktop Layout */}
      <div className="hidden lg:flex items-center justify-center min-h-[calc(100vh-4rem)] relative z-16 px-8 py-4 gap-8 xl:gap-12">
        <div className="flex flex-col items-center gap-1 z-30 mt-56">
          <button
            onClick={handleSpin}
            disabled={isSpinning || shouldShowResult}
            className="w-full max-w-[380px] relative transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
            data-testid="button-spin-desktop"
          >
            <img
              src={spinButtonImg}
              alt="Girar Agora"
              className={`w-full h-auto ${isSpinning || shouldShowResult ? "animate-pulse" : ""}`}
            />
          </button>

          <div className="flex gap-3 items-center">
            <button
              data-testid="button-bet-300"
              className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 300 ? "scale-105 drop-shadow-[0_0_14px_rgba(255,215,0,0.9)]" : "opacity-60"}`}
              onClick={() => setBetAmount(300)}
            >
              <img
                src={bet3ButtonImg}
                alt="R$ 3"
                className="w-full h-auto"
              />
            </button>
            <button
              data-testid="button-bet-500"
              className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "scale-105 drop-shadow-[0_0_14px_rgba(255,215,0,0.9)]" : "opacity-60"}`}
              onClick={() => setBetAmount(500)}
            >
              <img
                src={bet5ButtonImg}
                alt="R$ 5"
                className="w-full h-auto"
              />
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center">
          {isDesktop && (
            <div className="relative flex items-center justify-center">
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
      </div>

      {/* Background images - preloaded with fade-in transition */}
      <div
        className={`hidden md:block fixed inset-0 z-0 pointer-events-none transition-opacity duration-300 ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}
        style={{
          backgroundImage: `url(${carnivalBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        className={`md:hidden fixed inset-0 z-0 pointer-events-none transition-opacity duration-300 overflow-hidden ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}
        style={{ backgroundColor: "#3a1505" }}
      >
        <img
          src={carnivalBgMobile}
          alt=""
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center center",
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
        className="lg:hidden fixed bottom-14 sm:bottom-16 left-2 sm:left-3 z-[60] flex gap-2"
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

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col items-center justify-start h-[calc(100dvh-8rem)] sm:h-[calc(100dvh-9rem)] relative z-10 px-2 sm:px-4 pt-0 pb-16 overflow-visible touch-none">
        {/* Wheel with Deposit/Withdraw buttons next to pointer */}
        {!isDesktop && (
          <div className="relative flex items-center justify-center flex-shrink-0 -mt-4 z-[60]">
            {/* Deposit button - Left side of pointer */}
            {user && user.role !== "affiliate" && (
              <Link href="/wallet" className="absolute left-8 -top-2 z-20">
                <button
                  className="w-[120px] sm:w-[140px] transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
                  data-testid="button-deposit-mobile"
                >
                  <img
                    src={depositButtonImg}
                    alt="Depositar"
                    className="w-full h-auto drop-shadow-[0_4px_12px_rgba(0,200,0,0.3)]"
                  />
                </button>
              </Link>
            )}

            {/* Withdraw button - Right side of pointer */}
            {user && (
              <Link href="/wallet?tab=withdraw" className="absolute right-8 -top-2 z-20">
                <button
                  className="w-[120px] sm:w-[140px] transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
                  data-testid="button-withdraw-mobile"
                >
                  <img
                    src={withdrawButtonImg}
                    alt="Sacar"
                    className="w-full h-auto drop-shadow-[0_4px_12px_rgba(200,180,0,0.3)]"
                  />
                </button>
              </Link>
            )}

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

        <div className="w-full max-w-[320px] sm:max-w-[380px] flex flex-col gap-1 flex-shrink-0 -mt-8 relative z-[70]">
          {/* Bet amount buttons - ABOVE spin button */}
          <div className="flex gap-3 justify-center relative z-[70]">
            <button
              data-testid="button-bet-300-mobile"
              className={`w-[120px] sm:w-36 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 300 ? "scale-105 drop-shadow-[0_0_14px_rgba(255,215,0,0.9)]" : "opacity-60"}`}
              onClick={() => setBetAmount(300)}
            >
              <img
                src={bet3ButtonImg}
                alt="R$ 3"
                className="w-full h-auto"
              />
            </button>
            <button
              data-testid="button-bet-500-mobile"
              className={`w-[120px] sm:w-36 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "scale-105 drop-shadow-[0_0_14px_rgba(255,215,0,0.9)]" : "opacity-60"}`}
              onClick={() => setBetAmount(500)}
            >
              <img
                src={bet5ButtonImg}
                alt="R$ 5"
                className="w-full h-auto"
              />
            </button>
          </div>

          {/* Spin button - BELOW bet buttons */}
          <button
            onClick={handleSpin}
            disabled={isSpinning || shouldShowResult}
            className="w-[55%] mx-auto relative -mt-3 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
            data-testid="button-spin-mobile"
          >
            <img
              src={spinButtonImg}
              alt="Girar Agora"
              className={`w-full h-auto ${isSpinning || shouldShowResult ? "animate-pulse" : ""}`}
            />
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
