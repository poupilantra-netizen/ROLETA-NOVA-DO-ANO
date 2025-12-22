import { useState } from "react";
import { Layout } from "@/components/layout";
import { Wheel } from "@/components/wheel";
import { useSpin, useBalance } from "@/hooks/use-game";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Confetti from "react-confetti";
import { useWindowSize } from "@/hooks/use-window-size";
import { Trophy, Gift, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import dashboardBg from "@assets/gemini-image-2_Create_a_highly_detailed_mobile-first_dashboard_1766381754780.jpg";

// Prize lists matching backend
const SMALL_WHEEL_ITEMS = ["R$ 0,50", "R$ 3", "R$ 6", "R$ 10", "R$ 20", "R$ 50", "R$ 500", "R$ 1.000"];
const BIG_WHEEL_ITEMS = ["iPhone", "Tablet", "Geladeira", "Smart TV", "Notebook", "Playstation", "Bicicleta", "Smartwatch"];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"small" | "big">("small");
  const { mutate: spin, isPending: isSpinning } = useSpin();
  const { width, height } = useWindowSize();
  
  const [prizeResult, setPrizeResult] = useState<{ label: string, index: number } | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);

  // Wheel Items based on tab
  const items = activeTab === "small" ? SMALL_WHEEL_ITEMS : BIG_WHEEL_ITEMS;

  const handleSpin = () => {
    spin({ wheelType: activeTab }, {
      onSuccess: (data) => {
        setPrizeResult({ label: data.prizeLabel, index: data.prizeIndex });
        
        // Wait for animation (4s) + a little buffer before showing modal
        setTimeout(() => {
          setShowWinModal(true);
        }, 4500);
      }
    });
  };

  const handleCloseModal = () => {
    setShowWinModal(false);
    setPrizeResult(null);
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
      <div className="hidden md:flex items-center justify-center gap-12 h-[calc(100vh-8rem)] relative z-10">
        {/* Control Panel - Left Side */}
        <div className="flex flex-col gap-6 items-center">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-display font-bold gold-gradient-text">
              ESCOLHA SEU PRÊMIO
            </h2>
            
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full max-w-sm">
              <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border border-white/10 p-1">
                <TabsTrigger value="small" className="h-full data-[state=active]:bg-primary data-[state=active]:text-black text-base font-bold">
                  <Banknote className="w-5 h-5 mr-2" />
                  Dinheiro
                </TabsTrigger>
                <TabsTrigger value="big" className="h-full data-[state=active]:bg-secondary data-[state=active]:text-white text-base font-bold">
                  <Gift className="w-5 h-5 mr-2" />
                  Prêmios
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Card className="casino-card p-6 w-full max-w-sm space-y-4">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-muted-foreground">Custo por Giro</h3>
              <div className="text-4xl font-bold">
                {activeTab === "small" ? (
                  <span className="text-primary">R$ 5,00</span>
                ) : (
                  <span className="text-secondary">R$ 20,00</span>
                )}
              </div>
            </div>
            
            <div className="pt-4 border-t border-white/10">
              <h4 className="text-sm font-bold text-muted-foreground mb-3">Prêmios Disponíveis:</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {items.map((item, index) => (
                  <div key={index} className="bg-card/50 p-2 rounded text-center border border-white/5">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Button
            size="lg"
            variant="casino"
            className="w-full max-w-sm h-16 text-2xl"
            onClick={handleSpin}
            disabled={isSpinning || (!!prizeResult && !showWinModal)}
          >
            {(isSpinning || (!!prizeResult && !showWinModal)) ? "GIRANDO..." : "GIRAR AGORA"}
          </Button>
        </div>

        {/* Wheel - Right Side */}
        <div className="relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px]" />
           <Wheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             prizeIndex={prizeResult?.index ?? null}
             wheelType={activeTab}
           />
        </div>
      </div>

      {/* Mobile Layout: Original vertical */}
      <div className="md:hidden flex flex-col items-center gap-0 relative z-10">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full max-w-xs">
          <TabsList className="grid w-full grid-cols-2 h-12 bg-black/60 backdrop-blur-md border-2 border-white/20 p-1 rounded-full">
            <TabsTrigger value="small" className="h-full rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#FFD700] data-[state=active]:via-[#FDB931] data-[state=active]:to-[#FFD700] data-[state=active]:text-black data-[state=active]:shadow-[0_0_15px_rgba(255,215,0,0.6)] text-white/80 text-sm font-bold transition-all">
              <Banknote className="w-4 h-4 mr-1" />
              Dinheiro
            </TabsTrigger>
            <TabsTrigger value="big" className="h-full rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#0EA5E9] data-[state=active]:via-[#38BDF8] data-[state=active]:to-[#0EA5E9] data-[state=active]:text-white data-[state=active]:shadow-[0_0_15px_rgba(14,165,233,0.6)] text-white/80 text-sm font-bold transition-all">
              <Gift className="w-4 h-4 mr-1" />
              Prêmios
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative -mt-2">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[100px]" />
           
           <Wheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             prizeIndex={prizeResult?.index ?? null}
             wheelType={activeTab}
           />
        </div>

        <div className="flex gap-6 text-sm mt-[27px] mb-[27px] bg-black/60 backdrop-blur-sm px-6 py-3 rounded-full border border-white/20">
          <span className="text-white/90">Dinheiro: <span className="text-[#FFD700] font-bold drop-shadow-[0_0_8px_rgba(255,215,0,0.8)]">R$ 5</span></span>
          <span className="text-white/90">Prêmios: <span className="text-[#0EA5E9] font-bold drop-shadow-[0_0_8px_rgba(14,165,233,0.8)]">R$ 20</span></span>
        </div>
      </div>
      <Dialog open={showWinModal} onOpenChange={handleCloseModal}>
        <DialogContent className="border-2 border-primary/50 bg-card/95 backdrop-blur-xl sm:max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-3xl font-display gold-gradient-text text-center py-4">
              PARABÉNS!
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 flex flex-col items-center gap-4">
            <Trophy className="w-24 h-24 text-primary animate-bounce" />
            <div className="text-xl">
              Você ganhou:
              <div className="text-4xl font-bold mt-2 text-white">{prizeResult?.label}</div>
            </div>
          </div>
          <div className="flex justify-center pb-4">
            <Button onClick={handleCloseModal} size="lg" className="w-full max-w-xs bg-primary text-black font-bold">
              RESGATAR
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
