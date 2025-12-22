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
  wheelType: 'big' | 'small';
}

export function Wheel({ items, onSpin, spinning, prizeIndex, wheelType }: WheelProps) {
  const controls = useAnimation();
  const [rotation, setRotation] = useState(0);

  const segmentAngle = 360 / items.length;

  useEffect(() => {
    if (prizeIndex !== null && !spinning) {
      // Calculate target rotation to land on the prize
      // We want the prize to be at the TOP (270 degrees or -90 degrees in CSS)
      // But let's assume the indicator is at the top (0 deg).
      // If item 0 is at 0-45 deg, to select it, we rotate -22.5 deg.
      
      // Let's simplify:
      // Spin a few full rotations + specific angle
      const spins = 5; // number of full spins
      const baseRotation = 360 * spins;
      
      // Calculate angle to land on the specific segment
      // The wheel rotates clockwise. The indicator is static at the top.
      // To bring index i to the top, we need to rotate:
      // -(i * segmentAngle) - (segmentAngle / 2)
      
      const targetAngle = baseRotation + (360 - (prizeIndex * segmentAngle)); 
      // Add randomness within the segment for realism? Skipped for now for precision.
      
      controls.start({
        rotate: targetAngle,
        transition: {
          duration: 4,
          ease: [0.15, 0.85, 0.35, 1], // Custom cubic-bezier for realistic deceleration
        },
      }).then(() => {
        setRotation(targetAngle % 360);
      });
    }
  }, [prizeIndex, spinning, controls, segmentAngle]);


  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-[380px] h-[380px] md:w-[620px] md:h-[620px]">
        {/* Pointer */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-20 w-8 h-12 bg-white clip-path-polygon shadow-xl" 
             style={{ clipPath: "polygon(50% 100%, 0 0, 100% 0)" }}>
           <div className="w-full h-full bg-red-600 pt-[0px] pb-[0px] mt-[127px] mb-[127px]" />
        </div>

        {/* Outer Glow */}
        <div className="absolute inset-0 rounded-full blur-2xl bg-primary/20 z-0 animate-pulse" />

        {/* The Wheel */}
        <motion.div
          className="w-full h-full rounded-full relative z-10"
          animate={controls}
          initial={{ rotate: 0 }}
        >
          {/* Wheel Background Image */}
          <img 
            src={wheelBg} 
            alt="Wheel" 
            className="w-full h-full object-contain"
            draggable={false}
          />

          {/* Text Labels positioned on segments */}
          {items.map((item, index) => {
             // The wheel image has 8 segments starting from top-right going clockwise
             // Adjust starting angle to align with the image segments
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
             )
          })}
        </motion.div>
      </div>
      <Button 
        size="lg" 
        variant="casino" 
        className={cn("px-12 py-6 text-xl rounded-full", spinning && "opacity-50 cursor-not-allowed")}
        onClick={onSpin}
        disabled={spinning}
      >
        {spinning ? "GIRANDO..." : "GIRAR AGORA"}
      </Button>
    </div>
  );
}
