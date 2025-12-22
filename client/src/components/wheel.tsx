import { motion, useAnimation } from "framer-motion";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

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

  // Colors for segments
  const colors = [
    "#FFD700", // Gold
    "#0EA5E9", // Blue
    "#DC2626", // Red
    "#10B981", // Emerald
    "#8B5CF6", // Violet
    "#F97316", // Orange
    "#EC4899", // Pink
    "#6366F1", // Indigo
  ];

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="relative w-[300px] h-[300px] md:w-[400px] md:h-[400px]">
        {/* Pointer */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-20 w-8 h-12 bg-white clip-path-polygon shadow-xl" 
             style={{ clipPath: "polygon(50% 100%, 0 0, 100% 0)" }}>
           <div className="w-full h-full bg-red-600" />
        </div>

        {/* Outer Glow */}
        <div className="absolute inset-0 rounded-full blur-2xl bg-primary/20 z-0 animate-pulse" />

        {/* The Wheel */}
        <motion.div
          className="w-full h-full rounded-full border-4 border-slate-800 relative overflow-hidden shadow-2xl z-10 bg-slate-900"
          animate={controls}
          initial={{ rotate: 0 }}
        >
          {items.map((item, index) => {
            const rotate = index * segmentAngle;
            return (
              <div
                key={index}
                className="absolute w-[50%] h-[2px] top-[50%] left-[50%] origin-left flex items-center justify-end"
                style={{
                  transform: `rotate(${rotate}deg)`,
                }}
              >
                {/* Segment slice visual usually requires SVG or Clip-path magic. 
                    Simplified here: Using a centered div rotated. */}
              </div>
            );
          })}
          
          {/* SVG Implementation for proper slices */}
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {items.map((_, index) => {
              // Creating pie slices mathematically
              const startAngle = index * segmentAngle;
              const endAngle = (index + 1) * segmentAngle;
              
              const x1 = 50 + 50 * Math.cos((Math.PI * startAngle) / 180);
              const y1 = 50 + 50 * Math.sin((Math.PI * startAngle) / 180);
              const x2 = 50 + 50 * Math.cos((Math.PI * endAngle) / 180);
              const y2 = 50 + 50 * Math.sin((Math.PI * endAngle) / 180);
              
              const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`;
              
              return (
                <path
                  key={index}
                  d={pathData}
                  fill={index % 2 === 0 ? colors[index % colors.length] : '#1e293b'}
                  stroke="#0f172a"
                  strokeWidth="0.5"
                />
              );
            })}
          </svg>

          {/* Text Labels */}
          {items.map((item, index) => {
             // Position text in the middle of the slice
             const angle = index * segmentAngle + segmentAngle / 2;
             return (
               <div
                key={index}
                className="absolute w-[45%] h-[20px] top-[calc(50%-10px)] left-[50%] origin-left flex items-center justify-end pr-4"
                style={{
                  transform: `rotate(${angle}deg)`,
                }}
               >
                 <span className="text-white font-bold text-xs md:text-sm drop-shadow-md whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
                   {item}
                 </span>
               </div>
             )
          })}
          
          {/* Center Hub */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-slate-800 rounded-full border-4 border-slate-600 flex items-center justify-center z-20">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-orange-500 rounded-full animate-pulse" />
          </div>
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
