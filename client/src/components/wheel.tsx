import { motion, useAnimation } from "framer-motion";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import wheelBg from "@assets/gemini-image-2_Create_a_full_mobile_wheel_UI_asset_for_a_prize_1766382201558.png";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_asset_s_1766388008591.png";

interface WheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  prizeIndex: number | null;
  wheelType: "big" | "small";
}

export function Wheel({
  items,
  onSpin,
  spinning,
  prizeIndex,
  wheelType,
}: WheelProps) {
  const controls = useAnimation();
  const [currentRotation, setCurrentRotation] = useState(0);
  const segmentAngle = 360 / 8;

  // MAPEAMENTO CORRETO baseado em testes reais:
  // Backend 4 (Notebook) → Visual iPhone (pos 0)
  // Backend 6 (Bicicleta) → Visual Geladeira
  // Backend 0 (iPhone) → Visual Geladeira/Tablet
  // Padrão: offset de +4 posições
  const BACKEND_TO_VISUAL_BIG: Record<number, number> = {
    0: 4, // iPhone
    1: 5, // Tablet
    2: 6, // Geladeira
    3: 7, // TV Smart
    4: 0, // Notebook → Visual iPhone (confirmado!)
    5: 1, // Playstation
    6: 2, // Bicicleta → Visual Geladeira (confirmado!)
    7: 3, // Smartwatch
  };

  const BACKEND_TO_VISUAL_SMALL: Record<number, number> = {
    0: 0,
    1: 1,
    2: 2,
    3: 3,
    4: 4,
    5: 5,
    6: 6,
    7: 7,
  };

  const backendToVisual =
    wheelType === "big" ? BACKEND_TO_VISUAL_BIG : BACKEND_TO_VISUAL_SMALL;

  useEffect(() => {
    if (prizeIndex !== null && spinning) {
      const visualPosition = backendToVisual[prizeIndex];

      console.log(
        "Backend:",
        prizeIndex,
        items[prizeIndex],
        "Visual:",
        visualPosition,
      );

      const minSpins = 8 + Math.random() * 3;
      const fullRotations = 360 * minSpins;
      const prizeTargetAngle = visualPosition * segmentAngle + segmentAngle / 2;
      const targetRotation =
        currentRotation + fullRotations + (360 - (prizeTargetAngle % 360));
      const overshootAmount = 18;

      controls
        .start({
          rotate: targetRotation + overshootAmount,
          transition: { duration: 4.5, ease: [0.22, 1, 0.36, 1] },
        })
        .then(() =>
          controls.start({
            rotate: targetRotation,
            transition: { duration: 0.2, ease: [0.34, 1.56, 0.64, 1] },
          }),
        )
        .then(() => setCurrentRotation(targetRotation));
    }
  }, [
    prizeIndex,
    spinning,
    controls,
    currentRotation,
    items,
    wheelType,
    backendToVisual,
    segmentAngle,
  ]);

  const VISUAL_LABELS_BIG = [
    "iPhone", // 0 - topo
    "Tablet", // 1
    "Geladeira", // 2
    "TV Smart", // 3
    "Notebook", // 4
    "Playstation", // 5
    "Bicicleta", // 6
    "Smartwatch", // 7
  ];

  const VISUAL_LABELS_SMALL = [
    "R$ 0,50",
    "R$ 3",
    "R$ 6",
    "R$ 10",
    "R$ 20",
    "R$ 50",
    "R$ 500",
    "R$ 1.000",
  ];

  const visualLabels =
    wheelType === "big" ? VISUAL_LABELS_BIG : VISUAL_LABELS_SMALL;

  return (
    <div className="flex flex-col items-center gap-0">
      <div className="relative w-[360px] h-[360px] md:w-[500px] md:h-[500px] flex items-center justify-center">
        <img
          src={pointerImg}
          alt="Pointer"
          className="absolute z-20 w-14 h-14 md:w-16 md:h-16 object-contain pointer-events-none"
          style={{
            top: "70px",
            left: "50%",
            transform: "translateX(-50%)",
            filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8))",
          }}
        />

        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn(
              "absolute inset-0 rounded-full blur-2xl bg-primary/20 z-0 transition-all duration-300",
              spinning && "animate-pulse scale-110 bg-primary/40",
            )}
          />

          <motion.div
            className="relative w-full h-full z-10"
            animate={controls}
            initial={{ rotate: 0 }}
            style={{ willChange: "transform" }}
          >
            <img
              src={wheelBg}
              alt="Wheel"
              className="w-full h-full object-contain"
              draggable={false}
              style={{ backfaceVisibility: "hidden" }}
            />

            {visualLabels.map((label, visualIndex) => {
              const angle = visualIndex * segmentAngle + segmentAngle / 2 - 90;
              const translateDistance = window.innerWidth >= 768 ? -175 : -118;

              return (
                <span
                  key={visualIndex}
                  className="absolute text-white font-bold text-[10px] md:text-base drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-nowrap"
                  style={{
                    top: "50%",
                    left: "50%",
                    transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(${translateDistance}px)`,
                    backfaceVisibility: "hidden",
                  }}
                >
                  {label}
                </span>
              );
            })}
          </motion.div>
        </div>
      </div>

      <Button
        size="lg"
        variant="casino"
        className="md:hidden inline-flex items-center justify-center whitespace-nowrap ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 font-display tracking-wider uppercase bg-gradient-to-r from-[#FFD700] via-[#FDB931] to-[#FFD700] text-black font-black shadow-[0_0_40px_rgba(255,215,0,1),0_0_60px_rgba(255,215,0,0.6),inset_0_-3px_6px_rgba(0,0,0,0.3)] hover:shadow-[0_0_50px_rgba(255,215,0,1)] hover:scale-[1.05] active:scale-[0.95] transition-all duration-300 border-4 border-yellow-300/80 h-12 px-8 py-4 text-xl rounded-2xl pt-[22px] pb-[22px] mt-[29px] mb-[29px] ml-[0px] mr-[0px] pl-[41px] pr-[41px]"
        onClick={onSpin}
        disabled={spinning}
      >
        {spinning ? "GIRANDO..." : "GIRAR AGORA"}
      </Button>
    </div>
  );
}
