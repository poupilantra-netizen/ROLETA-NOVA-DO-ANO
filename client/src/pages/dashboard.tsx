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
import carnivalBgMobile from "@assets/gemini-image-2_Create_a_Brazilian_carnival_mobile_game_backgro_1769528095746.jpg";
import registerCardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766473690026.jpg";
import registerButtonImg from "@assets/gemini-2.5-flash-image_quero_um_botão_parecido_com_esse_fundo__1766473459115.png";
import spinButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_41_09_(1)_1769492531063.png";
import bet5ButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_47_18_(1)_1769492905772.png";
import bet10ButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_50_39_(1)_1769493074826.png";
import depositButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_02_59_10_(1)_1769493585277.png";
import withdrawButtonImg from "@assets/ChatGPT_Image_27_de_jan._de_2026,_03_03_29_(1)_1769493846335.png";
// ✅ Importar lista de prêmios da configuração centralizada
import { WHEEL_ITEMS_SMALL, WHEEL_ITEMS_BIG } from "@shared/wheel-config";

export default function Dashboard() {
  const { data: user } = useUser();
  const { data: balance } = useBalance();
  const { mutate: spin } = useSpin();
  const { mutate: claimPrize } = useClaimPrize();
  const { mutate: register, isPending: isRegisterPending } = useRegister();
  const { mutate: login, isPending: isLoginPending } = useLogin();
  const [, navigate] = useLocation();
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
    // Nova estrutura para roletas duplas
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

    // Se o usuário não estiver logado, redirecionar para página de login
    if (!user) {
      navigate("/auth");
      return;
    }

    try {
      setIsSpinning(true);
      setPrizeResult(null);
      setShowWinModal(false);

      spin(
        { wheelType: activeWheel, betAmount },
        {
          onSuccess: (result: any) => {
            // Nova estrutura de resultado com roletas duplas
            setPrizeResult({
              label: result.prizeLabel,
              payout: result.totalPayout || result.payout,
              angle: result.outerAngle || result.targetAngle,
              // Dados da roleta interna
              innerPrize: result.innerPrize,
              innerPayout: result.innerPayout,
              innerAngle: result.innerAngle,
              // Dados da roleta externa
              outerPrize: result.outerPrize,
              outerPayout: result.outerPayout,
              outerAngle: result.outerAngle,
              spinBoth: result.spinBoth,
            });

            // ⏱️ Aguardar animação completar (6.3s = 4.5s spin + 1.8s volta)
            setTimeout(() => {
              setIsSpinning(false);
              setShowWinModal(true);
            }, 6300);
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
          <div className="flex flex-col items-center gap-4 bg-black/60 backdrop-blur-md rounded-xl border-2 border-white/20 px-8 py-6 shadow-xl">
            <span className="text-lg text-white/90 font-bold">Escolha sua aposta:</span>
            <div className="flex gap-3 items-center">
              {activeWheel === "small" ? (
                <>
                  <button
                    data-testid="button-bet-500"
                    className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    <img src={bet5ButtonImg} alt="R$ 5" className="w-full h-auto" />
                  </button>
                  <button
                    data-testid="button-bet-1000"
                    className={`w-40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 1000 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                    onClick={() => setBetAmount(1000)}
                  >
                    <img src={bet10ButtonImg} alt="R$ 10" className="w-full h-auto" />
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
                    <img src={bet5ButtonImg} alt="R$ 5" className="w-full h-auto" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Spin Button - Image */}
          <button
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
            className="w-full max-w-[380px] relative transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
            data-testid="button-spin-desktop"
          >
            <img 
              src={spinButtonImg} 
              alt="Girar Agora" 
              className={`w-full h-auto ${isSpinning || (!!prizeResult && !showWinModal) ? "animate-pulse" : ""}`}
            />
          </button>
        </div>

        {/* Right Side - Wheel */}
        <div className="flex flex-col items-center">
          {/* Wheel - Only renders on desktop */}
          {isDesktop && (
            <div className="relative flex items-center justify-center">
              <CanvasWheel
                items={items}
                onSpin={handleSpin}
                spinning={(isSpinning || (!!prizeResult && !showWinModal)) && prizeResult?.spinBoth === true}
                targetAngle={prizeResult?.spinBoth ? (prizeResult?.outerAngle ?? null) : null}
                wheelType={activeWheel}
                isActive={true}
                innerSpinning={isSpinning || (!!prizeResult && !showWinModal)}
                innerTargetAngle={prizeResult?.innerAngle ?? null}
                spinBoth={prizeResult?.spinBoth ?? false}
              />
            </div>
          )}
        </div>
      </div>

      {/* Background image - Desktop */}
      <div
        className="hidden md:block fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${carnivalBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Background image - Mobile */}
      <div
        className="md:hidden fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${carnivalBgMobile})`,
          backgroundSize: "contain",
          backgroundPosition: "top center",
          backgroundRepeat: "no-repeat",
          backgroundColor: "#1a0a2e",
        }}
      />

      {/* Auth Buttons - Login and Register (Mobile only) - Bottom positioned */}
      <div
        className="lg:hidden fixed bottom-14 sm:bottom-16 left-2 sm:left-3 z-[60] flex gap-2"
        style={{ visibility: user ? "hidden" : "visible" }}
      >
        {/* Login Button */}
        <Link href="/auth">
          <Button
            data-testid="button-login-corner"
            variant="casino"
            className="h-9 sm:h-10 px-4 sm:px-5 font-bold text-xs sm:text-sm rounded-lg hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg"
          >
            LOGIN
          </Button>
        </Link>

        {/* Register Button */}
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

      {/* Action Buttons - Mobile only, positioned above footer, only if logged in */}
      {user && (
        <div className="lg:hidden fixed bottom-14 sm:bottom-16 left-2 sm:left-3 z-20 flex flex-row gap-1.5 sm:gap-2">
          {/* Deposit Button - Hidden for affiliates */}
          {user.role !== "affiliate" && (
            <Link href="/wallet">
              <button
                className="w-36 sm:w-44 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
                data-testid="button-deposit-mobile"
              >
                <img src={depositButtonImg} alt="Depositar" className="w-full h-auto" />
              </button>
            </Link>
          )}
          
          {/* Withdraw Button */}
          <Link href="/wallet?tab=withdraw">
            <button
              className="w-36 sm:w-44 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
              data-testid="button-withdraw-mobile"
            >
              <img src={withdrawButtonImg} alt="Sacar" className="w-full h-auto" />
            </button>
          </Link>
        </div>
      )}

      {/* Mobile Layout: Compact and centered */}
      <div className="lg:hidden flex flex-col items-center justify-start h-[calc(100vh-6.5rem)] sm:h-[calc(100vh-7rem)] relative z-10 px-2 sm:px-4 pt-2 sm:pt-4">
        {/* Wheel - Centered - Only renders on mobile */}
        {!isDesktop && (
          <div className="relative flex items-center justify-center">
            <CanvasWheel
              items={items}
              onSpin={handleSpin}
              spinning={(isSpinning || (!!prizeResult && !showWinModal)) && prizeResult?.spinBoth === true}
              targetAngle={prizeResult?.spinBoth ? (prizeResult?.outerAngle ?? null) : null}
              wheelType={activeWheel}
              isActive={true}
              innerSpinning={isSpinning || (!!prizeResult && !showWinModal)}
              innerTargetAngle={prizeResult?.innerAngle ?? null}
              spinBoth={prizeResult?.spinBoth ?? false}
            />
          </div>
        )}

        {/* Bottom Controls - Compact, close to wheel */}
        <div className="w-full max-w-[220px] xs:max-w-[260px] sm:max-w-[320px] mt-0 space-y-1">
          {/* Bet Selection - Mobile */}
          <div className="flex gap-1 sm:gap-2 justify-center">
            {activeWheel === "small" ? (
              <>
                <button
                  data-testid="button-bet-500-mobile"
                  className={`w-24 xs:w-28 sm:w-36 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                  onClick={() => setBetAmount(500)}
                >
                  <img src={bet5ButtonImg} alt="R$ 5" className="w-full h-auto" />
                </button>
                <button
                  data-testid="button-bet-1000-mobile"
                  className={`w-24 xs:w-28 sm:w-36 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 1000 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  <img src={bet10ButtonImg} alt="R$ 10" className="w-full h-auto" />
                </button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-300-mobile"
                  className={`flex-1 h-8 sm:h-10 text-xs sm:text-sm rounded-lg ${betAmount === 300 ? "btn-carnival-bet-active" : "btn-carnival-bet-inactive"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <button
                  data-testid="button-bet-500-mobile-big"
                  className={`w-24 xs:w-28 sm:w-36 transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] ${betAmount === 500 ? "ring-2 ring-white/80 rounded-full" : "opacity-60"}`}
                  onClick={() => setBetAmount(500)}
                >
                  <img src={bet5ButtonImg} alt="R$ 5" className="w-full h-auto" />
                </button>
              </>
            )}
          </div>

          {/* Spin Button - Image */}
          <button
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
            className="w-full relative transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
            data-testid="button-spin-mobile"
          >
            <img 
              src={spinButtonImg} 
              alt="Girar Agora" 
              className={`w-full h-auto max-h-[50px] sm:max-h-[60px] object-contain ${isSpinning || (!!prizeResult && !showWinModal) ? "animate-pulse" : ""}`}
            />
          </button>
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
                  {prizeResult?.spinBoth ? "DUPLA VITÓRIA! 🎉🎉" : "PARABÉNS! 🎉"}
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
                  // Exibição para duas roletas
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
                  // Exibição para uma roleta só
                  <div className="text-xl">
                    Você ganhou:
                    <div className="text-4xl font-bold mt-2 text-white">
                      {prizeResult?.innerPrize || prizeResult?.label}
                    </div>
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
