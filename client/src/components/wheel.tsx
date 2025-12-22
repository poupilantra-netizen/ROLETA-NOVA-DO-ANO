import { motion, useAnimation } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import wheelBg from "@assets/gemini-image-2_Create_a_clean_professional_prize_wheel_UI_asse_1766445066011.png";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_selecto_1766445549555.png";

interface WheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  targetAngle: number | null;
  wheelType: "big" | "small";
}

export function Wheel({
  items,
  onSpin,
  spinning,
  targetAngle,
  wheelType,
}: WheelProps) {
  const controls = useAnimation();
  const currentRotationRef = useRef(0);
  const lastTargetAngleRef = useRef<number | null>(null);
  const isAnimatingRef = useRef(false);
  const segmentAngle = 360 / 8;

  // MODO DE TESTE - Descobrir ângulos corretos
  const [testMode, setTestMode] = useState(true);
  const [currentTestAngle, setCurrentTestAngle] = useState(0);
  const testAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  const rotateToAngle = (angle: number) => {
    setCurrentTestAngle(angle);
    controls.start({
      rotate: 360 - angle,
      transition: { duration: 0.5, ease: "easeOut" }
    });
  };

  useEffect(() => {
    if (testMode) return; // Não anima se estiver em modo de teste
    
    if (targetAngle === null || !spinning) return;
    if (isAnimatingRef.current) return;
    if (lastTargetAngleRef.current === targetAngle) return;
    
    isAnimatingRef.current = true;
    lastTargetAngleRef.current = targetAngle;
    
    console.log("Animating to targetAngle:", targetAngle);
    
    const minSpins = 8 + Math.random() * 3;
    const fullRotations = 360 * minSpins;
    const finalRotation = currentRotationRef.current + fullRotations + (360 - targetAngle);
    const overshootAmount = 35;
    
    controls
      .start({
        rotate: finalRotation + overshootAmount,
        transition: { duration: 5, ease: [0.22, 1, 0.36, 1] },
      })
      .then(() => {
        return controls.start({
          rotate: finalRotation,
          transition: { duration: 0.4, ease: [0.34, 1.56, 0.64, 1] },
        });
      })
      .then(() => {
        currentRotationRef.current = finalRotation;
        isAnimatingRef.current = false;
      });
  }, [targetAngle, spinning, controls, testMode]);

  useEffect(() => {
    if (!spinning && targetAngle === null) {
      lastTargetAngleRef.current = null;
    }
  }, [spinning, targetAngle]);

  return (
    <div className="flex flex-col items-center gap-0">
      {/* PAINEL DE TESTE */}
      {testMode && (
        <div className="fixed top-4 right-4 bg-yellow-400 text-black p-4 rounded-lg shadow-xl z-50 max-w-sm">
          <h3 className="font-bold text-lg mb-2">Modo Teste - Descobrir Ângulos</h3>
          <p className="text-xs mb-3">Clique em cada ângulo e veja qual prêmio fica no pointer. Anote os resultados.</p>
          
          <div className="grid grid-cols-4 gap-2 mb-3">
            {testAngles.map(angle => (
              <button
                key={angle}
                onClick={() => rotateToAngle(angle)}
                className={cn(
                  "px-3 py-2 rounded font-bold text-sm transition-all",
                  currentTestAngle === angle 
                    ? "bg-green-600 text-white scale-110" 
                    : "bg-black text-white hover:bg-gray-800"
                )}
              >
                {angle}°
              </button>
            ))}
          </div>

          <div className="bg-red-600 text-white p-2 rounded mb-2">
            <p className="font-bold">Ângulo Atual: {currentTestAngle}°</p>
            <p className="text-xs">Qual prêmio está no pointer agora?</p>
          </div>

          <div className="bg-white p-2 rounded text-xs">
            <p className="font-bold mb-1">Instruções:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Clique em 0° - veja qual prêmio aponta</li>
              <li>Clique em 45° - veja qual prêmio aponta</li>
              <li>Continue para todos os ângulos</li>
              <li>Anote: "0°=iPhone", "45°=Tablet", etc</li>
            </ol>
          </div>

          <button
            onClick={() => setTestMode(false)}
            className="w-full mt-2 bg-green-600 text-white py-2 rounded font-bold"
          >
            Terminei - Desativar Teste
          </button>
        </div>
      )}

      <div className="relative w-[360px] h-[360px] md:w-[500px] md:h-[500px] flex items-center justify-center">
        {/* Linha guia vermelha para ajudar na visualização */}
        {testMode && (
          <div 
            className="absolute w-1 bg-red-500 opacity-70 z-30 pointer-events-none" 
            style={{ 
              height: '50%', 
              top: 0, 
              left: '50%', 
              transform: 'translateX(-50%)' 
            }} 
          />
        )}

        <img
          src={pointerImg}
          alt="Pointer"
          className="absolute z-20 w-14 h-14 md:w-16 md:h-16 object-contain pointer-events-none"
          style={{
            top: "-5px",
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

            {items.map((label, index) => {
              const angle = index * segmentAngle + segmentAngle / 2 - 90;
              const translateDistance = window.innerWidth >= 768 ? -175 : -118;

              return (
                <span
                  key={index}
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
        disabled={spinning || testMode}
      >
        {testMode ? "MODO TESTE ATIVO" : spinning ? "GIRANDO..." : "GIRAR AGORA"}
      </Button>
    </div>
  );
}
