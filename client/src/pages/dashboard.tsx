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
  const [wheelResetKey, setWheelResetKey] = useState(0);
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
      setWheelResetKey(prev => prev + 1); // Reset roda para R$ 0,00 no topo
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
          opacity: 0.15,
        }}
      />

      {/* Desktop Layout: Side by side */}
      <div className="hidden lg:flex items-center justify-center gap-12 h-[calc(100vh-8rem)] relative z-10">
        {/* Control Panel - Left Side */}
        <div className="flex flex-col gap-6 items-center">
          <div className="text-center space-y-4">
            <div className="relative inline-block px-8 py-4 bg-black/60 backdrop-blur-xl rounded-2xl border-2 border-primary/30 shadow-[0_0_40px_rgba(255,215,0,0.4)]">
              <img 
                src={escolhaText} 
                alt="ESCOLHA SEU PRÊMIO" 
                className="h-20 object-contain mx-auto drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] relative z-10"
              />
            </div>

            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full max-w-sm">
              <TabsList className="grid w-full grid-cols-2 h-16 bg-black/80 backdrop-blur-xl border-2 border-primary/30 p-1.5 rounded-xl shadow-[0_0_20px_rgba(255,215,0,0.3)]">
                <TabsTrigger value="small" className="h-full rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#FFD700] data-[state=active]:via-[#FDB931] data-[state=active]:to-[#FFD700] data-[state=active]:text-black data-[state=active]:shadow-[0_0_20px_rgba(255,215,0,0.8)] text-white/70 text-base font-bold transition-all duration-200">
                  <Banknote className="w-5 h-5 mr-2" />
                  Dinheiro
                </TabsTrigger>
                <TabsTrigger value="big" className="h-full rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#0EA5E9] data-[state=active]:via-[#38BDF8] data-[state=active]:to-[#0EA5E9] data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(14,165,233,0.8)] text-white/70 text-base font-bold transition-all duration-200">
                  <Gift className="w-5 h-5 mr-2" />
                  Prêmios
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Bet Selection */}
            <div className="flex gap-3 justify-center">
              {activeTab === "small" ? (
                <>
                  <Button
                    data-testid="button-bet-300"
                    variant={betAmount === 300 ? "default" : "outline"}
                    className={`px-6 py-3 text-lg font-bold ${betAmount === 300 ? "bg-gradient-to-r from-[#FFD700] to-[#FDB931] text-black border-2 border-yellow-300" : "border-2 border-primary/50 text-primary"}`}
                    onClick={() => setBetAmount(300)}
                  >
                    R$ 3
                  </Button>
                  <Button
                    data-testid="button-bet-500"
                    variant={betAmount === 500 ? "default" : "outline"}
                    className={`px-6 py-3 text-lg font-bold ${betAmount === 500 ? "bg-gradient-to-r from-[#FFD700] to-[#FDB931] text-black border-2 border-yellow-300" : "border-2 border-primary/50 text-primary"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    R$ 5
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    data-testid="button-bet-500-big"
                    variant={betAmount === 500 ? "default" : "outline"}
                    className={`px-6 py-3 text-lg font-bold ${betAmount === 500 ? "bg-gradient-to-r from-[#0EA5E9] to-[#38BDF8] text-white border-2 border-sky-300" : "border-2 border-sky-500/50 text-sky-400"}`}
                    onClick={() => setBetAmount(500)}
                  >
                    R$ 5
                  </Button>
                  <Button
                    data-testid="button-bet-1000"
                    variant={betAmount === 1000 ? "default" : "outline"}
                    className={`px-6 py-3 text-lg font-bold ${betAmount === 1000 ? "bg-gradient-to-r from-[#0EA5E9] to-[#38BDF8] text-white border-2 border-sky-300" : "border-2 border-sky-500/50 text-sky-400"}`}
                    onClick={() => setBetAmount(1000)}
                  >
                    R$ 10
                  </Button>
                </>
              )}
            </div>
          </div>

          <Card className="bg-black/80 backdrop-blur-xl border-2 border-primary/30 shadow-[0_0_30px_rgba(255,215,0,0.3)] p-6 w-full max-w-sm space-y-4">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-primary uppercase tracking-wider drop-shadow-[0_0_10px_rgba(255,215,0,0.8)]">Sua Aposta</h3>
              <div className="text-5xl font-bold font-display drop-shadow-[0_0_15px_rgba(255,215,0,1)]">
                {activeTab === "small" ? (
                  <span className="gold-gradient-text">R$ {(betAmount / 100).toFixed(0)}</span>
                ) : (
                  <span className="text-[#0EA5E9] drop-shadow-[0_0_15px_rgba(14,165,233,1)]">R$ {(betAmount / 100).toFixed(0)}</span>
                )}
              </div>
            </div>

            <div className="pt-4 border-t-2 border-primary/40">
              <h4 className="text-sm font-bold text-primary mb-3 uppercase tracking-wide drop-shadow-[0_0_8px_rgba(255,215,0,0.8)]">Prêmios Disponíveis:</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {items.map((item, index) => (
                  <div key={index} className="bg-gradient-to-br from-black/90 to-black/70 backdrop-blur-sm p-3 rounded-lg text-center border-2 border-primary/20 text-white font-bold shadow-[0_0_10px_rgba(255,215,0,0.2)]">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Button
            size="lg"
            variant="casino"
            className="w-full max-w-sm h-20 text-3xl font-display font-black tracking-wider bg-gradient-to-r from-[#FFD700] via-[#FDB931] to-[#FFD700] text-black shadow-[0_0_40px_rgba(255,215,0,1),0_0_80px_rgba(255,215,0,0.6),inset_0_-4px_8px_rgba(0,0,0,0.3)] hover:shadow-[0_0_60px_rgba(255,215,0,1),0_0_100px_rgba(255,215,0,0.8)] hover:scale-105 active:scale-95 transition-all duration-300 border-4 border-yellow-300/80 rounded-2xl"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {(isSpinning || (!!prizeResult && !showWinModal)) ? "GIRANDO..." : "GIRAR AGORA"}
          </Button>
        </div>

        {/* Wheel - Right Side */}
        <div className="relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px]" />
           <CanvasWheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             targetAngle={prizeResult?.angle ?? null}
             wheelType={activeTab}
             resetKey={wheelResetKey}
           />
        </div>
      </div>

      {/* Mobile Layout: Fit everything on screen */}
      <div className="md:hidden flex flex-col items-center justify-between h-[calc(100vh-7rem)] relative z-10 py-2">
        <div className="relative inline-block px-4 py-2 bg-black/60 backdrop-blur-xl rounded-xl border-2 border-primary/30 shadow-[0_0_30px_rgba(255,215,0,0.4)]">
          <img 
            src={escolhaText} 
            alt="ESCOLHA SEU PRÊMIO" 
            className="h-10 object-contain mx-auto drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] relative z-10"
          />
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full max-w-xs px-4">
          <TabsList className="grid w-full grid-cols-2 h-10 bg-black/60 backdrop-blur-md border-2 border-white/20 p-1 rounded-full ml-[0px] mr-[0px] mt-[4px] mb-[4px] pt-[0px] pb-[0px] pl-[0px] pr-[0px]">
            <TabsTrigger value="small" className="h-full rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#FFD700] data-[state=active]:via-[#FDB931] data-[state=active]:to-[#FFD700] data-[state=active]:text-black data-[state=active]:shadow-[0_0_15px_rgba(255,215,0,0.6)] text-white/80 text-xs font-bold transition-all">
              <Banknote className="w-3 h-3 mr-1" />
              Dinheiro
            </TabsTrigger>
            <TabsTrigger value="big" className="h-full rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#0EA5E9] data-[state=active]:via-[#38BDF8] data-[state=active]:to-[#0EA5E9] data-[state=active]:text-white data-[state=active]:shadow-[0_0_15px_rgba(14,165,233,0.6)] text-white/80 text-xs font-bold transition-all">
              <Gift className="w-3 h-3 mr-1" />
              Prêmios
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative flex-1 flex items-center justify-center">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-primary/10 rounded-full blur-[80px]" />

           <CanvasWheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             targetAngle={prizeResult?.angle ?? null}
             wheelType={activeTab}
             resetKey={wheelResetKey}
           />
        </div>

        {/* Mobile Bet Selection */}
        <div className="flex gap-2 bg-black/90 backdrop-blur-xl px-3 py-2 rounded-full border-2 border-primary/40 shadow-[0_0_25px_rgba(255,215,0,0.4)]">
          {activeTab === "small" ? (
            <>
              <Button
                size="sm"
                data-testid="button-bet-300-mobile"
                variant={betAmount === 300 ? "default" : "outline"}
                className={`text-xs px-3 ${betAmount === 300 ? "bg-[#FFD700] text-black" : "border-primary/50 text-primary"}`}
                onClick={() => setBetAmount(300)}
              >
                R$ 3
              </Button>
              <Button
                size="sm"
                data-testid="button-bet-500-mobile"
                variant={betAmount === 500 ? "default" : "outline"}
                className={`text-xs px-3 ${betAmount === 500 ? "bg-[#FFD700] text-black" : "border-primary/50 text-primary"}`}
                onClick={() => setBetAmount(500)}
              >
                R$ 5
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                data-testid="button-bet-500-big-mobile"
                variant={betAmount === 500 ? "default" : "outline"}
                className={`text-xs px-3 ${betAmount === 500 ? "bg-[#0EA5E9] text-white" : "border-sky-500/50 text-sky-400"}`}
                onClick={() => setBetAmount(500)}
              >
                R$ 5
              </Button>
              <Button
                size="sm"
                data-testid="button-bet-1000-mobile"
                variant={betAmount === 1000 ? "default" : "outline"}
                className={`text-xs px-3 ${betAmount === 1000 ? "bg-[#0EA5E9] text-white" : "border-sky-500/50 text-sky-400"}`}
                onClick={() => setBetAmount(1000)}
              >
                R$ 10
              </Button>
            </>
          )}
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