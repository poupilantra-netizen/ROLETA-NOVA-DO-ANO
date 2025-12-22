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
      
      <div className="flex flex-col items-center gap-8 relative z-10">
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl gold-gradient-text drop-shadow-lg">
            Gire e Ganhe
          </h1>
          <p className="text-muted-foreground">Escolha sua roleta e teste sua sorte!</p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full max-w-lg">
          <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border border-white/10 p-1">
            <TabsTrigger value="small" className="h-full data-[state=active]:bg-primary data-[state=active]:text-black text-lg font-bold">
              <Banknote className="w-5 h-5 mr-2" />
              Dinheiro
            </TabsTrigger>
            <TabsTrigger value="big" className="h-full data-[state=active]:bg-secondary data-[state=active]:text-white text-lg font-bold">
              <Gift className="w-5 h-5 mr-2" />
              Prêmios
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative py-8">
           {/* Background glow behind wheel */}
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-primary/10 rounded-full blur-[100px]" />
           
           <Wheel 
             items={items} 
             onSpin={handleSpin} 
             spinning={isSpinning || (!!prizeResult && !showWinModal)} 
             prizeIndex={prizeResult?.index ?? null}
             wheelType={activeTab}
           />
        </div>

        {/* Costs Info */}
        <Card className="bg-card/50 border-white/10 max-w-md w-full">
          <div className="p-4 flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Custo por giro (Dinheiro):</span>
            <span className="font-bold text-primary">R$ 5,00</span>
          </div>
          <div className="border-t border-white/5 mx-4" />
          <div className="p-4 flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Custo por giro (Prêmios):</span>
            <span className="font-bold text-secondary">R$ 20,00</span>
          </div>
        </Card>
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
