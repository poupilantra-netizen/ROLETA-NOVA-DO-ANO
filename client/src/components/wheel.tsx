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
  const [rotation, setRotation] = useState(0);

  const segmentAngle = 360 / items.length;

  useEffect(() => {
    if (prizeIndex !== null && !spinning) {
      const spins = 5;
      const baseRotation = 360 * spins;
      
      // Calculate the exact angle to position the prize under the pointer
      // The pointer is at the top (0 degrees)
      // We need to rotate the wheel so the prize segment center aligns with the pointer
      const prizeAngle = prizeIndex * segmentAngle;
      const offsetToCenter = segmentAngle / 2; // Center of the segment
      
      // Rotate clockwise to bring the prize to the top
      // We subtract because we're rotating the wheel, not the pointer
      const targetAngle = baseRotation - prizeAngle - offsetToCenter;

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
    <div className="flex flex-col items-center gap-0">
      <div className="relative w-[360px] h-[360px] md:w-[500px] md:h-[500px] flex items-center justify-center">
        {/* Pointer Image - Centered above the wheel */}
        <img
          src={pointerImg}
          alt="Pointer"
          className="absolute top-0 left-1/2 -translate-x-1/2 z-20 w-14 h-14 md:w-16 md:h-16 object-contain mt-[70px] md:mt-[89px]"
          style={{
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
              className="w-full h-full object-cover rounded-full mt-[34px] md:mt-[41px]"
              draggable={false}
            />

            {/* Text Labels positioned on segments */}
            {items.map((item, index) => {
              const angle = index * segmentAngle + segmentAngle / 2 - 90;
              const translateDistance = window.innerWidth >= 768 ? -175 : -118;
              return (
                <span
                  key={index}
                  className="absolute text-white font-bold text-[10px] md:text-base drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-nowrap mt-[34px] md:mt-[44px]"
                  style={{
                    top: "50%",
                    left: "50%",
                    transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(${translateDistance}px)`,
                  }}
                >
                  {item}
                </span>
              );
            })}
          </motion.div>
        </div>
      </div>
      {/* Botão apenas para mobile */}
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