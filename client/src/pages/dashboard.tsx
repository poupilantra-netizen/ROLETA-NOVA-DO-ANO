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
      <div className="flex flex-col items-center gap-0 relative z-10">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full max-w-xs">
          <TabsList className="grid w-full grid-cols-2 h-10 bg-card/50 border border-white/10 p-1">
            <TabsTrigger value="small" className="h-full data-[state=active]:bg-primary data-[state=active]:text-black text-sm font-bold">
              <Banknote className="w-4 h-4 mr-1" />
              Dinheiro
            </TabsTrigger>
            <TabsTrigger value="big" className="h-full data-[state=active]:bg-secondary data-[state=active]:text-white text-sm font-bold">
              <Gift className="w-4 h-4 mr-1" />
              Prêmios
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative -mt-2">
           {/* Background glow behind wheel */}
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] md:w-[600px] md:h-[600px] bg-primary/10 rounded-full blur-[100px]" />
           
           <Wheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             prizeIndex={prizeResult?.index ?? null}
             wheelType={activeTab}
           />
        </div>

        {/* Costs Info - Compact */}
        <div className="flex gap-4 text-xs text-muted-foreground mt-[27px] mb-[27px]">
          <span>Dinheiro: <span className="text-primary font-bold">R$ 5</span></span>
          <span>Prêmios: <span className="text-secondary font-bold">R$ 20</span></span>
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
