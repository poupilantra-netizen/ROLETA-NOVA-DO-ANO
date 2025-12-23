import { useState } from "react";
import { Layout } from "@/components/layout";
import { CanvasWheel } from "@/components/canvas-wheel";
import { useSpin, useBalance, useClaimPrize, useUser } from "@/hooks/use-game";
import { useRegister, useLogin } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import Confetti from "react-confetti";
import { useWindowSize } from "@/hooks/use-window-size";
import { Trophy, Gift, Banknote, Loader2 } from "lucide-react";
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
import mobileBg from "@assets/gemini-image-2_Create_a_premium_mobile_app_background_with_a_b_1766472237647.jpg";
import desktopBg from "@assets/gemini-image-2_Create_a_premium_mobile_app_background_with_a_b_1766473556548.jpg";
import registerCardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766473690026.jpg";
import registerButtonImg from "@assets/gemini-2.5-flash-image_quero_um_botão_parecido_com_esse_fundo__1766473459115.png";

// Prize lists matching backend EXACTLY - Nova ordem conforme SETORES_ROLETA_EXTERNA
const SMALL_WHEEL_ITEMS = [
  "R$ 0,00",
  "R$ 6,00",
  "R$ 10,00",
  "R$ 20,00",
  "R$ 50,00",
  "R$ 500,00",
  "R$ 1.000,00",
  "R$ 0,50",
];
const BIG_WHEEL_ITEMS = [
  "iPhone",
  "Tablet",
  "Geladeira",
  "TV Smart",
  "Notebook",
  "Playstation",
  "Bicicleta elétrica",
  "Smartwatch",
];

export default function Dashboard() {
  const { data: user } = useUser();
  const { data: balance } = useBalance();
  const { mutate: spin } = useSpin();
  const { mutate: claimPrize } = useClaimPrize();
  const { mutate: register, isPending: isRegisterPending } = useRegister();
  const { mutate: login, isPending: isLoginPending } = useLogin();
  const [activeTab, setActiveTab] = useState<"small" | "big">("small");
  const [betAmount, setBetAmount] = useState(300); // Default: R$ 3,00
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

  const registerForm = useForm<z.infer<typeof insertUserSchema>>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: { username: "", password: "", referredBy: "" },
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

  // Wheel Items based on tab
  const items = activeTab === "small" ? SMALL_WHEEL_ITEMS : BIG_WHEEL_ITEMS;

  const handleSpin = async () => {
    if (isSpinning) return;

    try {
      setIsSpinning(true);
      setPrizeResult(null);
      setShowWinModal(false);

      spin(
        { wheelType: activeTab, betAmount },
        {
          onSuccess: (result) => {
            setPrizeResult({
              label: result.prizeLabel,
              payout: result.payout,
              angle: result.targetAngle,
            });

            setTimeout(() => {
              setIsSpinning(false);
              setShowWinModal(true);
            }, 6000);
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
      await claimPrize(prizeResult.payout);
      setShowWinModal(false);
      setPrizeResult(null);
    } catch (error) {
      alert("Failed to claim prize");
    }
  };

  // Atualiza valor da aposta quando muda o tipo de roleta
  const handleTabChange = (value: string) => {
    setActiveTab(value as "small" | "big");
    if (value === "small") {
      setBetAmount(300); // R$ 3,00
    } else {
      setBetAmount(500); // R$ 5,00
    }
  };

  return (
    <Layout>
      {showWinModal && (
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
        />
      )}

      {/* Desktop Layout: Side by side */}
      <div className="hidden lg:flex items-center justify-center gap-16 h-[calc(100vh-8rem)] relative z-16">
        {/* Control Panel - Left Side */}
        <div className="flex flex-col gap-2 items-center w-[380px]">
          {/* Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 h-12 bg-[#1a365d]/90 backdrop-blur-sm border border-[#C9A962]/20 p-1 rounded-lg">
              <TabsTrigger
                value="small"
                className="h-full rounded-md data-[state=active]:bg-[#C9A962] data-[state=active]:text-[#1a365d] text-white/70 text-sm font-bold transition-all duration-200 gap-2"
              >
                <Banknote className="w-4 h-4" />
                Dinheiro
              </TabsTrigger>
              <TabsTrigger
                value="big"
                className="h-full rounded-md data-[state=active]:bg-[#2d7d8a] data-[state=active]:text-white text-white/70 text-sm font-bold transition-all duration-200 gap-2"
              >
                <Gift className="w-4 h-4" />
                Prêmios
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Bet Selection */}
          <div className="flex gap-2 w-full">
            {activeTab === "small" ? (
              <>
                <Button
                  data-testid="button-bet-300"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 300 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <Button
                  data-testid="button-bet-500"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 500 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-500-big"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 500 ? "bg-[#2d7d8a] text-white border-2 border-[#2d7d8a]" : "bg-[#1a365d]/90 border border-[#2d7d8a]/30 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
                <Button
                  data-testid="button-bet-1000"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 1000 ? "bg-[#2d7d8a] text-white border-2 border-[#2d7d8a]" : "bg-[#1a365d]/90 border border-[#2d7d8a]/30 text-white/80"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  R$ 10
                </Button>
              </>
            )}
          </div>

          {/* Bet Info Card */}
          <div className="bg-[#1a365d]/90 backdrop-blur-sm rounded-xl border border-[#C9A962]/20 p-5 w-full space-y-4">
            <div className="text-center space-y-1">
              <h3 className="text-xs font-medium text-[#C9A962]/80 uppercase tracking-widest">
                Sua Aposta
              </h3>
              <div className="text-4xl font-bold">
                {activeTab === "small" ? (
                  <span className="text-[#C9A962]">
                    R$ {(betAmount / 100).toFixed(0)}
                  </span>
                ) : (
                  <span className="text-[#2d7d8a]">
                    R$ {(betAmount / 100).toFixed(0)}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#C9A962]/20">
              <h4 className="text-xs font-medium text-[#C9A962]/80 uppercase tracking-widest mb-3">
                Prêmios Disponíveis:
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="bg-[#0f1a2d] p-2.5 rounded-lg text-center text-white/90 text-sm font-medium border border-[#C9A962]/10"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Spin Button */}
          <Button
            size="lg"
            className="w-full h-14 text-xl font-black tracking-wide bg-[#C9A962] hover:bg-[#D4AF37] text-[#1a365d] rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] border-2 border-[#A67C00]"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {isSpinning || (!!prizeResult && !showWinModal)
              ? "GIRANDO..."
              : "GIRAR AGORA"}
          </Button>
        </div>

        {/* Wheel - Right Side */}
        <div className="relative">
          <CanvasWheel
            items={items}
            onSpin={handleSpin}
            spinning={isSpinning || (!!prizeResult && !showWinModal)}
            targetAngle={prizeResult?.angle ?? null}
            wheelType={activeTab}
          />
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

      {/* Login Button - Left corner, shows if not logged in */}
      {!user && (
        <Button
          onClick={() => {
            setShowAuthModal(true);
            setAuthMode("login");
          }}
          data-testid="button-login-corner"
          variant="casino"
          className="fixed top-4 left-4 z-20 h-12 px-6 font-black text-base rounded-xl hover:scale-105 active:scale-95 transition-all duration-200 drop-shadow-xl"
        >
          LOGIN
        </Button>
      )}

      {/* Register Button - Mobile only, shows if not logged in */}
      {!user && (
        <div className="lg:hidden fixed top-16 left-1/2 -translate-x-1/2 z-20">
          <button
            onClick={() => {
              setShowAuthModal(true);
              setAuthMode("signup");
            }}
            data-testid="button-register-mobile"
            className="hover:scale-105 active:scale-95 transition-all duration-200 drop-shadow-xl"
          >
            <img
              src={registerButtonImg}
              alt="Cadastre-se"
              className="h-12 w-auto"
            />
          </button>
        </div>
      )}

      {/* Deposit Button - Mobile only, positioned above footer, only if logged in */}
      {user && (
        <Link href="/wallet" className="lg:hidden fixed bottom-49 right-2 z-20">
          <img
            src="/deposit-button.png"
            alt="Depositar"
            className="h-12 w-auto cursor-pointer hover:scale-105 transition-transform drop-shadow-lg"
            data-testid="button-deposit-mobile"
          />
        </Link>
      )}

      {/* Mobile Layout: Compact and centered */}
      <div className="lg:hidden flex flex-col items-center justify-center h-[calc(100vh-7rem)] relative z-10 px-4">
        {/* Tabs - Close to wheel */}
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="w-full max-w-[280px] mb-0"
        >
          <TabsList className="grid w-full grid-cols-2 h-9 bg-[#1a365d]/90 backdrop-blur-sm border border-[#C9A962]/20 p-0.5 rounded-lg">
            <TabsTrigger
              value="small"
              className="h-full rounded-md data-[state=active]:bg-[#C9A962] data-[state=active]:text-[#1a365d] text-white/70 text-xs font-bold gap-1"
            >
              <Banknote className="w-3 h-3" />
              Dinheiro
            </TabsTrigger>
            <TabsTrigger
              value="big"
              className="h-full rounded-md data-[state=active]:bg-[#2d7d8a] data-[state=active]:text-white text-white/70 text-xs font-bold gap-1"
            >
              <Gift className="w-3 h-3" />
              Prêmios
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Wheel - Centered */}
        <div className="relative flex items-center justify-center">
          <CanvasWheel
            items={items}
            onSpin={handleSpin}
            spinning={isSpinning || (!!prizeResult && !showWinModal)}
            targetAngle={prizeResult?.angle ?? null}
            wheelType={activeTab}
          />
        </div>

        {/* Bottom Controls - Compact, close to wheel */}
        <div className="w-full max-w-[280px] mt-2 space-y-2">
          {/* Bet Selection - Inline */}
          <div className="flex gap-2">
            {activeTab === "small" ? (
              <>
                <Button
                  data-testid="button-bet-300-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 300 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <Button
                  data-testid="button-bet-500-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 500 ? "bg-[#C9A962] text-[#1a365d] border-2 border-[#A67C00]" : "bg-[#1a365d]/90 border border-[#C9A962]/30 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-500-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 500 ? "bg-[#2d7d8a] text-white border-2 border-[#2d7d8a]" : "bg-[#1a365d]/90 border border-[#2d7d8a]/30 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
                <Button
                  data-testid="button-bet-1000-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 1000 ? "bg-[#2d7d8a] text-white border-2 border-[#2d7d8a]" : "bg-[#1a365d]/90 border border-[#2d7d8a]/30 text-white/80"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  R$ 10
                </Button>
              </>
            )}
          </div>

          {/* Spin Button */}
          <Button
            className="w-full h-12 text-lg font-black bg-[#C9A962] hover:bg-[#D4AF37] text-[#1a365d] rounded-xl border-2 border-[#A67C00]"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {isSpinning || (!!prizeResult && !showWinModal)
              ? "GIRANDO..."
              : "GIRAR AGORA"}
          </Button>
        </div>
      </div>
      <Dialog
        open={showWinModal}
        onOpenChange={(open) => {
          if (!open) handleClaimPrize();
        }}
      >
        <DialogContent className="border-2 border-primary/50 bg-card/95 backdrop-blur-xl sm:max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-3xl font-display gold-gradient-text text-center py-4">
              PARABÉNS!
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
        </DialogContent>
      </Dialog>

      {/* Auth Modal - Login/Signup */}
      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        <DialogContent
          className="w-[90vw] sm:max-w-lg bg-cover bg-center overflow-hidden rounded-2xl p-0 border-4 border-primary/80 backdrop-blur-2xl"
          style={{
            backgroundImage: `url(${registerCardBg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            maxHeight: "90vh",
            overflowY: "auto",
          }}
        >
          {/* Dark overlay for better text visibility */}
          <div className="absolute inset-0 bg-black/75 pointer-events-none" />

          <div className="relative z-10 p-8 sm:p-10">
            {/* Mode Toggle Buttons */}
            <div className="flex gap-3 mb-8">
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
                <DialogHeader className="mb-8 text-center">
                  <DialogTitle className="text-5xl font-black gold-gradient-text">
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
                    className="space-y-6"
                  >
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-black text-base block mb-2">
                            Usuário
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="seu_usuario"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-12 text-base font-bold"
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
                          <FormLabel className="text-white font-black text-base block mb-2">
                            Senha
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="••••••••"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-12 text-base font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full font-black text-lg h-14 mt-8"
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
                <DialogHeader className="mb-8 text-center">
                  <DialogTitle className="text-5xl font-black gold-gradient-text">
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
                    className="space-y-5"
                  >
                    <FormField
                      control={registerForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-black text-base block mb-2">
                            Usuário
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="seu_usuario"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-12 text-base font-bold"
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
                          <FormLabel className="text-white font-black text-base block mb-2">
                            Senha
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="••••••••"
                              {...field}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-12 text-base font-bold"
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
                          <FormLabel className="text-white font-black text-base block mb-2">
                            Código de Indicação (Opcional)
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="CODIGO123"
                              {...field}
                              value={field.value || ""}
                              className="bg-white/25 border-white/50 border-2 text-white placeholder:text-white/70 focus:bg-white/35 h-12 text-base font-bold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full font-black text-lg h-14 mt-8"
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