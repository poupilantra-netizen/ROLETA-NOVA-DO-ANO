import { useState } from "react";
import { Layout } from "@/components/layout";
import { CanvasWheel } from "@/components/canvas-wheel";
import { useSpin, useBalance, useClaimPrize, useUser } from "@/hooks/use-game";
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
import { Trophy, Gift, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import dashboardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766381754780.jpg";
import escolhaText from "@assets/gemini-image-2_Create_a_transparent_PNG_text_graphic_that_says_1766390464141.png";

// Prize lists matching backend EXACTLY - Nova ordem conforme SETORES_ROLETA_EXTERNA
const SMALL_WHEEL_ITEMS = ["R$ 0,00", "R$ 6,00", "R$ 10,00", "R$ 20,00", "R$ 50,00", "R$ 500,00", "R$ 1.000,00", "R$ 0,50"];
const BIG_WHEEL_ITEMS = ["iPhone", "Tablet", "Geladeira", "TV Smart", "Notebook", "Playstation", "Bicicleta elétrica", "Smartwatch"];

export default function Dashboard() {
  const { data: user } = useUser();
  const { data: balance } = useBalance();
  const { mutate: spin } = useSpin();
  const { mutate: claimPrize } = useClaimPrize();
  const [activeTab, setActiveTab] = useState<"small" | "big">("small");
  const [betAmount, setBetAmount] = useState(300); // Default: R$ 3,00
  const [isSpinning, setIsSpinning] = useState(false);
  const [prizeResult, setPrizeResult] = useState<{ label: string; payout: number; angle: number } | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const { width, height } = useWindowSize();

  // Wheel Items based on tab
  const items = activeTab === "small" ? SMALL_WHEEL_ITEMS : BIG_WHEEL_ITEMS;

  const handleSpin = async () => {
    if (isSpinning) return;

    try {
      setIsSpinning(true);
      setPrizeResult(null);
      setShowWinModal(false);

      spin({ wheelType: activeTab, betAmount }, {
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
        }
      });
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
      {showWinModal && <Confetti width={width} height={height} recycle={false} numberOfPieces={500} />}
      {/* Desktop background image */}
      <div 
        className="hidden md:block fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url(${dashboardBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Desktop Layout: Side by side */}
      <div className="hidden lg:flex items-center justify-center gap-16 h-[calc(100vh-8rem)] relative z-10">
        {/* Control Panel - Left Side */}
        <div className="flex flex-col gap-4 items-center w-[380px]">
          {/* ESCOLHA SEU PRÊMIO Banner */}
          <div className="relative w-full">
            <img 
              src={escolhaText} 
              alt="ESCOLHA SEU PRÊMIO" 
              className="h-16 object-contain mx-auto drop-shadow-[0_0_20px_rgba(255,215,0,0.8)]"
            />
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-2 h-12 bg-[#1a1a2e]/90 backdrop-blur-sm border border-white/10 p-1 rounded-lg">
              <TabsTrigger value="small" className="h-full rounded-md data-[state=active]:bg-[#FFD700] data-[state=active]:text-black text-white/70 text-sm font-bold transition-all duration-200 gap-2">
                <Banknote className="w-4 h-4" />
                Dinheiro
              </TabsTrigger>
              <TabsTrigger value="big" className="h-full rounded-md data-[state=active]:bg-[#1a1a2e] data-[state=active]:text-white data-[state=active]:border data-[state=active]:border-white/20 text-white/70 text-sm font-bold transition-all duration-200 gap-2">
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
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 300 ? "bg-[#FFD700] text-black border-2 border-[#FFD700]" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <Button
                  data-testid="button-bet-500"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 500 ? "bg-[#FFD700] text-black border-2 border-[#FFD700]" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-500-big"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 500 ? "bg-[#0EA5E9] text-white border-2 border-[#0EA5E9]" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
                <Button
                  data-testid="button-bet-1000"
                  className={`flex-1 h-11 text-base font-bold rounded-lg transition-all ${betAmount === 1000 ? "bg-[#0EA5E9] text-white border-2 border-[#0EA5E9]" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  R$ 10
                </Button>
              </>
            )}
          </div>

          {/* Bet Info Card */}
          <div className="bg-[#0f0f1a]/95 backdrop-blur-sm rounded-xl border border-white/10 p-5 w-full space-y-4">
            <div className="text-center space-y-1">
              <h3 className="text-xs font-medium text-white/60 uppercase tracking-widest">Sua Aposta</h3>
              <div className="text-4xl font-bold">
                {activeTab === "small" ? (
                  <span className="text-[#FFD700]">R$ {(betAmount / 100).toFixed(0)}</span>
                ) : (
                  <span className="text-[#0EA5E9]">R$ {(betAmount / 100).toFixed(0)}</span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-white/10">
              <h4 className="text-xs font-medium text-white/60 uppercase tracking-widest mb-3">Prêmios Disponíveis:</h4>
              <div className="grid grid-cols-2 gap-2">
                {items.map((item, index) => (
                  <div key={index} className="bg-[#1a1a2e] p-2.5 rounded-lg text-center text-white/90 text-sm font-medium">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Spin Button */}
          <Button
            size="lg"
            className="w-full h-14 text-xl font-black tracking-wide bg-[#FFD700] hover:bg-[#FDB931] text-black rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {(isSpinning || (!!prizeResult && !showWinModal)) ? "GIRANDO..." : "GIRAR AGORA"}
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

      {/* Mobile Layout: Fit everything on screen */}
      <div className="lg:hidden flex flex-col items-center h-[calc(100vh-7rem)] relative z-10 py-3 px-4 gap-3">
        {/* Header with banner */}
        <img 
          src={escolhaText} 
          alt="ESCOLHA SEU PRÊMIO" 
          className="h-12 object-contain drop-shadow-[0_0_15px_rgba(255,215,0,0.6)]"
        />

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full max-w-xs">
          <TabsList className="grid w-full grid-cols-2 h-10 bg-[#1a1a2e]/90 backdrop-blur-sm border border-white/10 p-1 rounded-lg">
            <TabsTrigger value="small" className="h-full rounded-md data-[state=active]:bg-[#FFD700] data-[state=active]:text-black text-white/70 text-xs font-bold gap-1">
              <Banknote className="w-3 h-3" />
              Dinheiro
            </TabsTrigger>
            <TabsTrigger value="big" className="h-full rounded-md data-[state=active]:bg-[#1a1a2e] data-[state=active]:text-white data-[state=active]:border data-[state=active]:border-white/20 text-white/70 text-xs font-bold gap-1">
              <Gift className="w-3 h-3" />
              Prêmios
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Wheel */}
        <div className="relative flex-1 flex items-center justify-center min-h-0">
           <CanvasWheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             targetAngle={prizeResult?.angle ?? null}
             wheelType={activeTab}
           />
        </div>

        {/* Bottom Controls */}
        <div className="w-full max-w-xs space-y-3 pb-2">
          {/* Bet Selection */}
          <div className="flex gap-2">
            {activeTab === "small" ? (
              <>
                <Button
                  data-testid="button-bet-300-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 300 ? "bg-[#FFD700] text-black" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(300)}
                >
                  R$ 3
                </Button>
                <Button
                  data-testid="button-bet-500-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 500 ? "bg-[#FFD700] text-black" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="button-bet-500-big-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 500 ? "bg-[#0EA5E9] text-white" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(500)}
                >
                  R$ 5
                </Button>
                <Button
                  data-testid="button-bet-1000-mobile"
                  className={`flex-1 h-10 text-sm font-bold rounded-lg ${betAmount === 1000 ? "bg-[#0EA5E9] text-white" : "bg-[#1a1a2e]/90 border border-white/20 text-white/80"}`}
                  onClick={() => setBetAmount(1000)}
                >
                  R$ 10
                </Button>
              </>
            )}
          </div>

          {/* Spin Button */}
          <Button
            className="w-full h-12 text-lg font-black bg-[#FFD700] hover:bg-[#FDB931] text-black rounded-xl"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {(isSpinning || (!!prizeResult && !showWinModal)) ? "GIRANDO..." : "GIRAR AGORA"}
          </Button>
        </div>
      </div>
      <Dialog open={showWinModal} onOpenChange={(open) => { if (!open) handleClaimPrize(); }}>
        <DialogContent className="border-2 border-primary/50 bg-card/95 backdrop-blur-xl sm:max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-3xl font-display gold-gradient-text text-center py-4">
              PARABÉNS!
            </DialogTitle>
            <VisuallyHidden>
              <DialogDescription>Você ganhou um prêmio na roleta</DialogDescription>
            </VisuallyHidden>
          </DialogHeader>
          <div className="py-6 flex flex-col items-center gap-4">
            <Trophy className="w-24 h-24 text-primary animate-bounce" />
            <div className="text-xl">
              Você ganhou:
              <div className="text-4xl font-bold mt-2 text-white">{prizeResult?.label}</div>
            </div>
          </div>
          <div className="flex justify-center pb-4">
            <Button onClick={handleClaimPrize} className="w-full" size="lg" variant="casino">
              Resgatar Prêmio
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}