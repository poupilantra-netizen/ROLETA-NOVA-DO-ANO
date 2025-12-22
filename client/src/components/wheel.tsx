import { motion, useAnimation } from "framer-motion";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import wheelBg from "@assets/gemini-image-2_Create_a_full_mobile_wheel_UI_asset_for_a_prize_1766382201558.png";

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
  const [rotation, setRotation] = useState(0);

  const segmentAngle = 360 / items.length;

  useEffect(() => {
    if (prizeIndex !== null && !spinning) {
      const spins = 5;
      const baseRotation = 360 * spins;
      const targetAngle = baseRotation + (360 - prizeIndex * segmentAngle);

      controls
        .start({
          rotate: targetAngle,
          transition: {
            duration: 4,
            ease: [0.15, 0.85, 0.35, 1],
          },
        })
        .then(() => {
          setRotation(targetAngle % 360);
        });
    }
  }, [prizeIndex, spinning, controls, segmentAngle]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-[440px] h-[440px] md:w-[700px] md:h-[700px] flex items-center justify-center">
        {/* Pointer Triangle - Centered above the wheel */}
        <div
          className="absolute -top-2 z-20"
          style={{
            width: 0,
            height: 0,
            borderLeft: "20px solid transparent",
            borderRight: "20px solid transparent",
            borderTop: "32px solid #FFD700",
            filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8))",
          }}
        />

        <div className="relative w-full h-full rounded-full overflow-hidden">
          {/* Outer Glow */}
          <div className="absolute inset-0 rounded-full blur-2xl bg-primary/20 z-0 animate-pulse" />

          {/* The Wheel */}
          <motion.div
            className="w-full h-full rounded-full relative z-10 overflow-hidden"
            animate={controls}
            initial={{ rotate: 0 }}
          >
            {/* Wheel Background Image */}
            <img
              src={wheelBg}
              alt="Wheel"
              className="w-full h-full object-cover rounded-full"
              draggable={false}
            />

            {/* Text Labels positioned on segments */}
            {items.map((item, index) => {
              const angle = index * segmentAngle + segmentAngle / 2 - 90;
              return (
                <div
                  key={index}
                  className="absolute w-[42%] h-[24px] top-[calc(50%-12px)] left-[50%] origin-left flex items-center justify-end pr-6"
                  style={{
                    transform: `rotate(${angle}deg)`,
                  }}
                >
                  <span className="text-white font-bold text-[10px] md:text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-nowrap">
                    {item}
                  </span>
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>

      <Button
        size="lg"
        variant="casino"
        className={cn(
          "px-12 py-6 text-xl rounded-full",
          spinning && "opacity-50 cursor-not-allowed",
        )}
        onClick={onSpin}
        disabled={spinning}
      >
        {spinning ? "GIRANDO..." : "GIRAR AGORA"}
      </Button>
    </div>
  );
}
