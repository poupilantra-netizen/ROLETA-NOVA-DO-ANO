import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { CanvasWheel } from "@/components/canvas-wheel";
import { useSpin, useBalance, useClaimPrize, useUser } from "@/hooks/use-game";
import { useRegister, useLogin } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import Confetti from "react-confetti";
import { useWindowSize } from "@/hooks/use-window-size";
import { Trophy, Loader2, Frown, Wallet, ArrowDownToLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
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
import mobileBg from "@assets/gemini-image-2_Create_a_premium_mobile_app_background_with_a_b_1766472237647.jpg";
import desktopBg from "@assets/gemini-image-2_Create_a_premium_mobile_app_background_with_a_b_1766473556548.jpg";
import registerCardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766473690026.jpg";
import registerButtonImg from "@assets/gemini-2.5-flash-image_quero_um_botão_parecido_com_esse_fundo__1766473459115.png";
// ✅ Importar lista de prêmios da configuração centralizada
import { WHEEL_ITEMS_SMALL, WHEEL_ITEMS_BIG } from "@shared/wheel-config";

export default function Dashboard() {
  const { data: user } = useUser();
  const { data: balance } = useBalance();
  const { mutate: spin } = useSpin();
  const { mutate: claimPrize } = useClaimPrize();
  const { mutate: register, isPending: isRegisterPending } = useRegister();
  const { mutate: login, isPending: isLoginPending } = useLogin();
  const [activeWheel, setActiveWheel] = useState<"small" | "big">("small");
  const [betAmount, setBetAmount] = useState(500); // Default: R$ 5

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

    // Se o usuário não estiver logado, abrir modal de login/cadastro
    if (!user) {
      setShowAuthModal(true);
      setAuthMode("signup");
      return;
    }

    try {
      setIsSpinning(true);
      setPrizeResult(null);
      setShowWinModal(false);

      spin(
        { wheelType: activeWheel, betAmount },
        {
          onSuccess: (result) => {
            console.log("🎰 Resultado do spin:", result);

            setPrizeResult({
              label: result.prizeLabel,
              payout: result.payout,
              angle: result.targetAngle,
            });

            // ⏱️ Aguardar animação completar (6.3s = 4.5s spin + 1.8s volta)
            setTimeout(() => {
              setIsSpinning(false);
              setShowWinModal(true);
            }, 6300); // ← Ajustado para duração total da animação near-miss
          },
          onError: (error: any) => {
            setIsSpinning(false);
            alert(error.message || "Failed to spin");
          },
        },
      );
    } catch (error: any) {
      setIsSpinning(false);
      alert(error.message || "Failed to spin");
    }
  };

  const handleClaimPrize = async () => {
    if (!prizeResult) return;

    try {
      // ✅ Claim prize (mesmo se for NADA, payout = 0)
      await claimPrize(prizeResult.payout);
      setShowWinModal(false);
      setPrizeResult(null);
    } catch (error) {
      alert("Failed to claim prize");
    }
  };

  // ✅ Verificar se é NADA
  const isNada = prizeResult?.label === "NADA";

  // ✅ Selecionar itens corretos baseado na roleta ativa
  const items = activeWheel === "big" ? WHEEL_ITEMS_BIG : WHEEL_ITEMS_SMALL;

  return (
    <Layout>
      {/* ✅ Confetti apenas se NÃO for NADA */}
      {showWinModal && !isNada && (
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
        />
      )}

      {/* Desktop Layout: Controls on left, wheel on right */}
      <div className="hidden lg:flex items-center justify-center min-h-[calc(100vh-4rem)] relative z-16 px-8 py-4 gap-8 xl:gap-12">
        {/* Left Side - Controls */}
        <div className="flex flex-col items-center gap-6 z-30">
          {/* Bet Selection */}
          <div className="flex flex-col items-center gap-4 bg-[#1a365d]/90 backdrop-blur-md rounded-xl border-2 border-[#C9A962]/30 px-8 py-6 shadow-xl">
            <span className="text-lg text-white/90 font-bold">Escolha sua aposta:</span>
            <div className="flex gap-3">
              {activeWheel === "small" ? (
                <>
                  <Button
                    data-testid="button-bet-500"
                    className={`h-12 px-10 text-lg font-bold rounded-lg transition-all shadow-md ${betAmount === 500 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#0f1a2d] border-2 border-[#C9A962]/30 text-white/80 hover:bg-[#1a365d]"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    R$ 5
                  </Button>
                  <Button
                    data-testid="button-bet-1000"
                    className={`h-12 px-10 text-lg font-bold rounded-lg transition-all shadow-md ${betAmount === 1000 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#0f1a2d] border-2 border-[#C9A962]/30 text-white/80 hover:bg-[#1a365d]"}`}
                    onClick={() => setBetAmount(1000)}
                  >
                    R$ 10
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    data-testid="button-bet-300"
                    className={`h-12 px-10 text-lg font-bold rounded-lg transition-all shadow-md ${betAmount === 300 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#0f1a2d] border-2 border-[#C9A962]/30 text-white/80 hover:bg-[#1a365d]"}`}
                    onClick={() => setBetAmount(300)}
                  >
                    R$ 3
                  </Button>
                  <Button
                    data-testid="button-bet-500-big"
                    className={`h-12 px-10 text-lg font-bold rounded-lg transition-all shadow-md ${betAmount === 500 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#0f1a2d] border-2 border-[#C9A962]/30 text-white/80 hover:bg-[#1a365d]"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    R$ 5
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Spin Button */}
          <Button
            size="lg"
            className="w-full h-16 px-16 text-2xl font-black tracking-wide bg-[#C9A962] hover:bg-[#D4AF37] text-[#1a365d] rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] border-2 border-[#A67C00] btn-glow-spin"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {isSpinning || (!!prizeResult && !showWinModal)
              ? "GIRANDO..."
              : "GIRAR AGORA"}
          </Button>
        </div>

        {/* Right Side - Wheel */}
        <div className="flex flex-col items-center">
          {/* Wheel Selector - Above wheel */}
          <div className="flex gap-3 mb-4 z-30">
            <Button
              data-testid="button-wheel-small"
              onClick={() => setActiveWheel("small")}
              className={`h-11 px-8 text-base font-bold rounded-xl transition-all ${
                activeWheel === "small"
                  ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00] btn-glow-gold"
                  : "bg-[#1a365d]/90 border-2 border-[#C9A962]/30 text-white/80 hover:bg-[#1a365d] shadow-lg"
              }`}
            >
              Roleta Prêmios
            </Button>
            <Button
              data-testid="button-wheel-big"
              onClick={() => setActiveWheel("big")}
              className={`h-11 px-8 text-base font-bold rounded-xl transition-all ${
                activeWheel === "big"
                  ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00] btn-glow-gold"
                  : "bg-[#1a365d]/90 border-2 border-[#C9A962]/30 text-white/80 hover:bg-[#1a365d] shadow-lg"
              }`}
            >
              Roleta Dinheiro
            </Button>
          </div>

          {/* Wheel - Only renders on desktop */}
          {isDesktop && (
            <div className="relative flex items-center justify-center">
              <CanvasWheel
                items={items}
                onSpin={handleSpin}
                spinning={isSpinning || (!!prizeResult && !showWinModal)}
                targetAngle={prizeResult?.angle ?? null}
                wheelType={activeWheel}
                isActive={true}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile background image */}
      <div
        className="lg:hidden fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${mobileBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Desktop background image */}
      <div
        className="hidden lg:block fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${desktopBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Auth Buttons - Login and Register (Mobile only) - Bottom positioned */}
      <div
        className="lg:hidden fixed bottom-14 sm:bottom-16 left-2 sm:left-3 z-[60] flex gap-2"
        style={{ visibility: user ? "hidden" : "visible" }}
      >
        {/* Login Button */}
        <Button
          onClick={() => {
            setShowAuthModal(true);
            setAuthMode("login");
          }}
          data-testid="button-login-corner"
          variant="casino"
          className="h-9 sm:h-10 px-4 sm:px-5 font-bold text-xs sm:text-sm rounded-lg hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg"
        >
          LOGIN
        </Button>

        {/* Register Button */}
        <button
          onClick={() => {
            setShowAuthModal(true);
            setAuthMode("signup");
          }}
          data-testid="button-register-mobile"
          className="hover:scale-105 active:scale-95 transition-all duration-200"
        >
          <img
            src={registerButtonImg}
            alt="Cadastre-se"
            className="h-9 sm:h-10 w-auto"
          />
        </button>
      </div>

      {/* Action Buttons - Mobile only, positioned above footer, only if logged in */}
      {user && (
        <div className="lg:hidden fixed bottom-14 sm:bottom-16 left-2 sm:left-3 z-20 flex flex-row gap-1.5 sm:gap-2">
          {/* Deposit Button - Hidden for affiliates */}
          {user.role !== "affiliate" && (
            <Link href="/wallet">
              <Button
                variant="casino"
                className="h-9 sm:h-10 px-3 sm:px-4 font-bold text-xs sm:text-sm rounded-lg shadow-lg shadow-yellow-500/20"
                data-testid="button-deposit-mobile"
              >
                <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" />
                Depositar
              </Button>
            </Link>
          )}
          
          {/* Withdraw Button */}
          <Link href="/wallet?tab=withdraw">
            <Button
              variant="outline"
              className="h-9 sm:h-10 px-3 sm:px-4 font-bold text-xs sm:text-sm rounded-lg border-green-500/50 text-green-400 bg-black/70 backdrop-blur-sm shadow-lg"
              data-testid="button-withdraw-mobile"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" />
              Sacar
            </Button>
          </Link>
        </div>
      )}

      {/* Mobile Layout: Compact and centered */}
      <div className="lg:hidden flex flex-col items-center justify-start h-[calc(100vh-6.5rem)] sm:h-[calc(100vh-7rem)] relative z-10 px-2 sm:px-4 pt-2 sm:pt-4">
        {/* Wheel Selector - Mobile */}
        <div className="flex gap-1.5 sm:gap-2 w-full max-w-[260px] sm:max-w-[300px] mb-2 sm:mb-3">
          <Button
            data-testid="button-wheel-small-mobile"
            onClick={() => setActiveWheel("small")}
            className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm font-bold rounded-lg transition-all ${
              activeWheel === "small"
                ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00] btn-glow-gold"
                : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"
            }`}
          >
            Prêmios
          </Button>
          <Button
            data-testid="button-wheel-big-mobile"
            onClick={() => setActiveWheel("big")}
            className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm font-bold rounded-lg transition-all ${
              activeWheel === "big"
                ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00] btn-glow-gold"
                : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"
            }`}
          >
            Dinheiro
          </Button>
        </div>

        {/* Wheel - Centered - Only renders on mobile */}
        {!isDesktop && (
          <div className="relative flex items-center justify-center">
            <CanvasWheel
              items={items}
              onSpin={handleSpin}
              spinning={isSpinning || (!!prizeResult && !showWinModal)}
              targetAngle={prizeResult?.angle ?? null}
              wheelType={activeWheel}
              isActive={true}
            />
          </div>
        )}

        {/* Bottom Controls - Compact, close to wheel */}
        <div className="w-full max-w-[240px] sm:max-w-[280px] mt-1 sm:mt-2 space-y-1.5 sm:space-y-2">
          {/* Bet Selection - Mobile */}
          <div className="flex gap-1.5 sm:gap-2">
            {activeWheel === "small" ? (
              <>
                <Button
                  data-testid="button-bet-500-mobile"
                  className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm font-bold rounded-lg ${betAmount === 500 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
                <Button
                  data-testid="button-bet-1000-mobile"
                  className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm font-bold rounded-lg ${betAmount === 1000 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  R$ 10
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-300-mobile"
                  className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm font-bold rounded-lg ${betAmount === 300 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <Button
                  data-testid="button-bet-500-mobile-big"
                  className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm font-bold rounded-lg ${betAmount === 500 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
              </>
            )}
          </div>

          {/* Spin Button */}
          <Button
            className="w-full h-10 sm:h-12 text-base sm:text-lg font-black bg-[#C9A962] hover:bg-[#D4AF37] text-[#1a365d] rounded-lg sm:rounded-xl border-2 border-[#A67C00] btn-glow-spin"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {isSpinning || (!!prizeResult && !showWinModal)
              ? "GIRANDO..."
              : "GIRAR AGORA"}
          </Button>
        </div>
      </div>

      {/* ✅ MODAL DE RESULTADO - Com tratamento para NADA */}
      <Dialog
        open={showWinModal}
        onOpenChange={(open) => {
          if (!open) handleClaimPrize();
        }}
      >
        <DialogContent className="border-2 border-primary/50 bg-card/95 backdrop-blur-xl sm:max-w-md text-center">
          {isNada ? (
            // ❌ MODAL PARA "NADA"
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
                    {prizeResult?.label}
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
            // 🎉 MODAL PARA PRÊMIOS
            <>
              <DialogHeader>
                <DialogTitle className="text-3xl font-display gold-gradient-text text-center py-4">
                  PARABÉNS! 🎉
                </DialogTitle>
                <VisuallyHidden>
                  <DialogDescription>
                    Você ganhou um prêmio na roleta
                  </DialogDescription>
                </VisuallyHidden>
              </DialogHeader>
              <div className="py-6 flex flex-col items-center gap-4">
                <Trophy className="w-24 h-24 text-primary animate-bounce" />
                <div className="text-xl">
                  Você ganhou:
                  <div className="text-4xl font-bold mt-2 text-white">
                    {prizeResult?.label}
                  </div>
                </div>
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

      {/* Auth Modal - Login/Signup */}
      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        <DialogContent
          className="w-[85vw] sm:max-w-md bg-cover bg-center overflow-hidden rounded-xl p-0 border-2 border-primary/80 backdrop-blur-2xl max-h-[85vh] overflow-y-auto"
          style={{
            backgroundImage: `url(${registerCardBg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {/* Dark overlay for better text visibility */}
          <div className="absolute inset-0 bg-black/75 pointer-events-none z-0" />

          <div className="relative z-10 p-5 sm:p-8">
            {/* Mode Toggle Buttons */}
            <div className="flex gap-2 mb-5">
              <Button
                onClick={() => {
                  setAuthMode("login");
                  loginForm.reset();
                }}
                variant={authMode === "login" ? "casino" : "outline"}
                className="flex-1 font-black text-lg h-12"
              >
                LOGIN
              </Button>
              <Button
                onClick={() => {
                  setAuthMode("signup");
                  registerForm.reset();
                }}
                variant={authMode === "signup" ? "casino" : "outline"}
                className="flex-1 font-black text-lg h-12"
              >
                CADASTRO
              </Button>
            </div>

            {/* LOGIN FORM */}
            {authMode === "login" && (
              <>
                <DialogHeader className="mb-4 text-center">
                  <DialogTitle className="text-3xl font-black gold-gradient-text">
                    LOGIN
                  </DialogTitle>
                  <VisuallyHidden>
                    <DialogDescription>
                      Faça login na sua conta
                    </DialogDescription>
                  </VisuallyHidden>
                </DialogHeader>
                <Form {...loginForm}>
                  <form
                    onSubmit={loginForm.handleSubmit(onLogin)}
                    className="space-y-4"
                  >
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-bold text-sm block mb-1">
                            Usuário
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="seu_usuario"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-10 text-sm font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-bold text-sm block mb-1">
                            Senha
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="••••••••"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-10 text-sm font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full font-black text-base h-12 mt-4"
                      variant="casino"
                      disabled={isLoginPending}
                    >
                      {isLoginPending ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                        "ENTRAR"
                      )}
                    </Button>
                  </form>
                </Form>
              </>
            )}

            {/* SIGNUP FORM */}
            {authMode === "signup" && (
              <>
                <DialogHeader className="mb-4 text-center">
                  <DialogTitle className="text-3xl font-black gold-gradient-text">
                    CRIAR CONTA
                  </DialogTitle>
                  <VisuallyHidden>
                    <DialogDescription>
                      Crie sua conta para jogar
                    </DialogDescription>
                  </VisuallyHidden>
                </DialogHeader>
                <Form {...registerForm}>
                  <form
                    onSubmit={registerForm.handleSubmit(onRegister)}
                    className="space-y-3"
                  >
                    <FormField
                      control={registerForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-bold text-sm block mb-1">
                            Usuário
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="seu_usuario"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-10 text-sm font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-bold text-sm block mb-1">
                            Senha
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="••••••••"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-10 text-sm font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-bold text-sm block mb-1">
                            Telefone (WhatsApp)
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              placeholder="(11) 99999-9999"
                              {...field}
                              value={field.value || ""}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-10 text-sm font-bold"
                              data-testid="input-phone-modal"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="referredBy"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-bold text-sm block mb-1">
                            Código de Indicação (Opcional)
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="CODIGO123"
                              {...field}
                              value={field.value || ""}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-10 text-sm font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full font-black text-base h-12 mt-4"
                      variant="casino"
                      disabled={isRegisterPending}
                    >
                      {isRegisterPending ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                        "CRIAR CONTA"
                      )}
                    </Button>
                  </form>
                </Form>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
