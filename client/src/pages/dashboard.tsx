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
import carnivalBg from "@assets/gemini-image-2_Brazilian_carnival_illustrated_background_in_ca_1769491651392.jpg";
import carnivalBgMobile from "@assets/gemini-image-2_REFAÇA_ESSA_IMAGEM_IDENTICA_QUERO_ELA_IDENTICA__1769788160189.jpg";
import registerCardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766473690026.jpg";
import registerButtonImg from "@assets/gemini-2.5-flash-image_quero_um_botão_parecido_com_esse_fundo__1766473459115.png";
import spinButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_41_09_(1)_1769492531063.png";
import bet5ButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_47_18_(1)_1769492905772.png";
import bet10ButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_50_39_(1)_1769493074826.png";
import depositButtonImg from "@assets/gemini-image-2_Create_a_premium_carnival_themed_deposit_banner_1769789554338.jpg";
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
  const [betAmount, setBetAmount] = useState(500);

  useEffect(() => {
    if (activeWheel === "small") {
      if (betAmount !== 500 && betAmount !== 1000) {
        setBetAmount(500);
      }
    } else {
      if (betAmount !== 300 && betAmount !== 500) {
        setBetAmount(300);
      }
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

  const isNada =
    prizeResult?.label === "NADA" || prizeResult?.innerPrize === "NADA";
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
        <div className="flex flex-col items-center gap-6 z-30">
          <div className="flex flex-col items-center gap-4 bg-black/60 backdrop-blur-md rounded-xl border-2 border-white/20 px-8 py-6 shadow-xl">
            <span className="text-lg text-white/90 font-bold">
              Escolha sua aposta:
            </span>
            <div className="flex gap-3 items-center">
              {activeWheel === "small" ? (
                <>
                  <button
                    data-testid="button-bet-500"
                    className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    <img
                      src={bet5ButtonImg}
                      alt="R$ 5"
                      className="w-full h-auto"
                    />
                  </button>
                  <button
                    data-testid="button-bet-1000"
                    className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 1000 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                    onClick={() => setBetAmount(1000)}
                  >
                    <img
                      src={bet10ButtonImg}
                      alt="R$ 10"
                      className="w-full h-auto"
                    />
                  </button>
                </>
              ) : (
                <>
                  <Button
                    data-testid="button-bet-300"
                    className={`h-14 px-12 text-xl rounded-lg transition-all shadow-md ${betAmount === 300 ? "btn-carnival-bet-active" : "btn-carnival-bet-inactive"}`}
                    onClick={() => setBetAmount(300)}
                  >
                    R$ 3
                  </Button>
                  <button
                    data-testid="button-bet-500-big"
                    className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    <img
                      src={bet5ButtonImg}
                      alt="R$ 5"
                      className="w-full h-auto"
                    />
                  </button>
                </>
              )}
            </div>
          </div>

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

      {/* Background images */}
      <div
        className="hidden md:block fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${carnivalBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        className="md:hidden fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${carnivalBgMobile})`,
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          backgroundRepeat: "no-repeat",
          backgroundColor: "#1a0a2e",
        }}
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

        <Link
          href="/auth"
          data-testid="button-register-mobile"
          className="hover:scale-105 active:scale-95 transition-all duration-200"
        >
          <img
            src={registerButtonImg}
            alt="Cadastre-se"
            className="h-9 sm:h-10 w-auto"
          />
        </Link>
      </div>

      {/* Action Buttons - Mobile */}
      {user && (
        <div className="lg:hidden fixed bottom-14 sm:bottom-16 left-2 sm:left-3 z-20 flex flex-row gap-1.5 sm:gap-2">
          {user.role !== "affiliate" && (
            <Link href="/wallet">
              <button
                className="w-36 sm:w-44 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
                data-testid="button-deposit-mobile"
              >
                <img
                  src={depositButtonImg}
                  alt="Depositar"
                  className="w-full h-auto"
                />
              </button>
            </Link>
          )}

          <Link href="/wallet?tab=withdraw">
            <button
              className="w-36 sm:w-44 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
              data-testid="button-withdraw-mobile"
            >
              <img
                src={withdrawButtonImg}
                alt="Sacar"
                className="w-full h-auto"
              />
            </button>
          </Link>
        </div>
      )}

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col items-center justify-start h-[calc(100vh-6.5rem)] sm:h-[calc(100vh-7rem)] relative z-10 px-2 sm:px-4 pt-2 sm:pt-4">
        {!isDesktop && (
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

        <div className="w-full max-w-[280px] xs:max-w-[320px] sm:max-w-[380px] -mt-2 space-y-1">
          <div className="flex gap-2 sm:gap-3 justify-center">
            {activeWheel === "small" ? (
              <>
                <button
                  data-testid="button-bet-500-mobile"
                  className={`w-28 xs:w-32 sm:w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                  onClick={() => setBetAmount(500)}
                >
                  <img
                    src={bet5ButtonImg}
                    alt="R$ 5"
                    className="w-full h-auto"
                  />
                </button>
                <button
                  data-testid="button-bet-1000-mobile"
                  className={`w-28 xs:w-32 sm:w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 1000 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  <img
                    src={bet10ButtonImg}
                    alt="R$ 10"
                    className="w-full h-auto"
                  />
                </button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-300-mobile"
                  className={`flex-1 h-10 sm:h-12 text-sm sm:text-base rounded-lg ${betAmount === 300 ? "btn-carnival-bet-active" : "btn-carnival-bet-inactive"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <button
                  data-testid="button-bet-500-mobile-big"
                  className={`w-28 xs:w-32 sm:w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                  onClick={() => setBetAmount(500)}
                >
                  <img
                    src={bet5ButtonImg}
                    alt="R$ 5"
                    className="w-full h-auto"
                  />
                </button>
              </>
            )}
          </div>

          <button
            onClick={handleSpin}
            disabled={isSpinning || shouldShowResult}
            className="w-full relative transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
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
                    <div className="mb-4">
                      <span className="text-white/70">Prêmio Físico:</span>
                      <div className="text-3xl font-bold text-yellow-400">
                        {prizeResult?.outerPrize}
                      </div>
                    </div>
                    <div className="mb-2">
                      <span className="text-white/70">+</span>
                    </div>
                    <div>
                      <span className="text-white/70">Dinheiro:</span>
                      <div className="text-3xl font-bold text-green-400">
                        {prizeResult?.innerPrize}
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-white/20">
                      <span className="text-white/70">Total em dinheiro:</span>
                      <div className="text-2xl font-bold text-white">
                        R$ {((prizeResult?.payout || 0) / 100).toFixed(2)}
                      </div>
                    </div>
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
