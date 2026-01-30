import { useRef, useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/gemini-image-2_Create_a_carnival_themed_roulette_pointer_for_a_1769529486945.png";
import wheelImageSmall from "@assets/imagem_cortada_circular_1769490522189.png";
import wheelImageBig from "@assets/imagem_cortada_circular_(3)_1766531744721.png";
import innerMoneyWheel from "@assets/imagem_cortada_circular_(2)_1769495427313.png";
import { getSetoresByType } from "@shared/wheel-config";

interface CanvasWheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  targetAngle: number | null;
  wheelType: "big" | "small";
  isActive?: boolean;
  innerSpinning?: boolean;
  innerTargetAngle?: number | null;
  spinBoth?: boolean;
}

export function CanvasWheel({
  items,
  onSpin,
  spinning,
  targetAngle,
  wheelType,
  isActive = true,
  innerSpinning = false,
  innerTargetAngle = null,
  spinBoth = false,
}: CanvasWheelProps) {
  // Estados principais
  const [wheelSize, setWheelSize] = useState(360);
  const [currentRotationDeg, setCurrentRotationDeg] = useState(0);
  const [innerWheelRotation, setInnerWheelRotation] = useState(0);
  const [showGlow, setShowGlow] = useState(false);
  const [innerShowGlow, setInnerShowGlow] = useState(false);
  const [pointerRotation, setPointerRotation] = useState(0);
  const [isIdle, setIsIdle] = useState(true);
  const [idleRotation, setIdleRotation] = useState(0);

  // Refs para controle de animação
  const outerAnimationRef = useRef<number | null>(null);
  const innerAnimationRef = useRef<number | null>(null);
  const idleAnimationRef = useRef<number | null>(null);
  const pointerTickRef = useRef<number | null>(null);
  const currentOuterRotation = useRef(0);
  const currentInnerRotation = useRef(0);

  const wheelImage = wheelType === "big" ? wheelImageBig : wheelImageSmall;

  // ============================================
  // ANIMAÇÃO IDLE (quando não está girando)
  // ============================================
  useEffect(() => {
    if (
      spinning ||
      innerSpinning ||
      targetAngle !== null ||
      innerTargetAngle !== null
    ) {
      setIsIdle(false);
      if (idleAnimationRef.current) {
        cancelAnimationFrame(idleAnimationRef.current);
        idleAnimationRef.current = null;
      }
      setIdleRotation(0);
      return;
    }

    setIsIdle(true);
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = (elapsed % 5000) / 5000;
      const angle = Math.sin(progress * Math.PI * 2) * 17.5;
      setIdleRotation(angle);
      idleAnimationRef.current = requestAnimationFrame(animate);
    };

    idleAnimationRef.current = requestAnimationFrame(animate);

    return () => {
      if (idleAnimationRef.current) {
        cancelAnimationFrame(idleAnimationRef.current);
      }
    };
  }, [spinning, innerSpinning, targetAngle, innerTargetAngle]);

  // ============================================
  // ANIMAÇÃO POINTER TICK
  // ============================================
  useEffect(() => {
    const shouldTick = spinning || innerSpinning;

    if (!shouldTick) {
      setPointerRotation(0);
      if (pointerTickRef.current) {
        cancelAnimationFrame(pointerTickRef.current);
        pointerTickRef.current = null;
      }
      return;
    }

    const tickAnimation = () => {
      const elapsed = Date.now() % 160;
      const progress = elapsed / 160;
      const rotation = Math.sin(progress * Math.PI * 2) * 8;
      setPointerRotation(rotation);
      pointerTickRef.current = requestAnimationFrame(tickAnimation);
    };

    pointerTickRef.current = requestAnimationFrame(tickAnimation);

    return () => {
      if (pointerTickRef.current) {
        cancelAnimationFrame(pointerTickRef.current);
      }
    };
  }, [spinning, innerSpinning]);

  // ============================================
  // ANIMAÇÃO ROLETA EXTERNA (OUTER)
  // ============================================
  useEffect(() => {
    // Limpar animação anterior
    if (outerAnimationRef.current) {
      cancelAnimationFrame(outerAnimationRef.current);
      outerAnimationRef.current = null;
    }

    // Se não tem targetAngle, não animar
    if (targetAngle === null || !spinning) {
      console.log("🎰 [Outer] Sem animação", { targetAngle, spinning });
      return;
    }

    console.log("🎰 [Outer] 🚀 INICIANDO!", {
      targetAngle,
      currentRotation: currentOuterRotation.current,
    });

    const startDeg = currentOuterRotation.current;
    const currentNormalized = ((startDeg % 360) + 360) % 360;
    const whereIsNow = (targetAngle + currentNormalized) % 360;
    const angleToRotate = (360 - whereIsNow) % 360;
    const numSpins = 6 + Math.floor(Math.random() * 3);
    const finalDeg = startDeg + numSpins * 360 + angleToRotate;

    const overshootDeg = 40;
    const overshootTarget = finalDeg + overshootDeg;
    const mainDuration = 4500;
    const bounceDuration = 1800;
    const totalDuration = mainDuration + bounceDuration;

    console.log("🎰 [Outer] Cálculos:", { startDeg, finalDeg, numSpins });

    setShowGlow(false);
    let animStart = 0;

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    const animate = (timestamp: number) => {
      if (!animStart) animStart = timestamp;
      const elapsed = timestamp - animStart;
      const progress = Math.min(elapsed / totalDuration, 1);

      let rotation: number;
      if (elapsed < mainDuration) {
        const phase1 = elapsed / mainDuration;
        const eased = easeOutCubic(phase1);
        rotation = startDeg + (overshootTarget - startDeg) * eased;
      } else {
        const phase2 = (elapsed - mainDuration) / bounceDuration;
        const easedBounce =
          phase2 < 0.5
            ? 2 * phase2 * phase2
            : 1 - Math.pow(-2 * phase2 + 2, 2) / 2;
        rotation = overshootTarget - overshootDeg * easedBounce;
      }

      currentOuterRotation.current = rotation;
      setCurrentRotationDeg(rotation);

      if (progress < 1) {
        outerAnimationRef.current = requestAnimationFrame(animate);
      } else {
        console.log("🎰 [Outer] ✅ Completo!");
        currentOuterRotation.current = finalDeg;
        setCurrentRotationDeg(finalDeg);
        setShowGlow(true);
        setTimeout(() => setShowGlow(false), 1500);
      }
    };

    outerAnimationRef.current = requestAnimationFrame(animate);

    return () => {
      if (outerAnimationRef.current) {
        cancelAnimationFrame(outerAnimationRef.current);
      }
    };
  }, [targetAngle, spinning]); // Dependências mínimas

  // ============================================
  // ANIMAÇÃO ROLETA INTERNA (INNER)
  // ============================================
  useEffect(() => {
    // Limpar animação anterior
    if (innerAnimationRef.current) {
      cancelAnimationFrame(innerAnimationRef.current);
      innerAnimationRef.current = null;
    }

    // Se não tem innerTargetAngle, não animar
    if (innerTargetAngle === null || !innerSpinning) {
      console.log("🎰 [Inner] Sem animação", {
        innerTargetAngle,
        innerSpinning,
      });
      return;
    }

    console.log("🎰 [Inner] 🚀 INICIANDO!", {
      innerTargetAngle,
      currentRotation: currentInnerRotation.current,
    });

    const startDeg = currentInnerRotation.current;
    const currentNormalized = ((startDeg % 360) + 360) % 360;
    const whereIsNow = (innerTargetAngle + currentNormalized) % 360;
    const angleToRotate = (360 - whereIsNow) % 360;
    const numSpins = 5 + Math.floor(Math.random() * 3);
    const finalDeg = startDeg + numSpins * 360 + angleToRotate;
    const duration = spinBoth ? 5200 : 5500;

    console.log("🎰 [Inner] Cálculos:", { startDeg, finalDeg, numSpins });

    setInnerShowGlow(false);
    let animStart = 0;

    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    const animate = (timestamp: number) => {
      if (!animStart) animStart = timestamp;
      const elapsed = timestamp - animStart;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutQuart(progress);

      const rotation = startDeg + (finalDeg - startDeg) * eased;
      currentInnerRotation.current = rotation;
      setInnerWheelRotation(rotation);

      if (progress < 1) {
        innerAnimationRef.current = requestAnimationFrame(animate);
      } else {
        console.log("🎰 [Inner] ✅ Completo!");
        currentInnerRotation.current = finalDeg;
        setInnerWheelRotation(finalDeg);
        setInnerShowGlow(true);
        setTimeout(() => setInnerShowGlow(false), 1500);
      }
    };

    innerAnimationRef.current = requestAnimationFrame(animate);

    return () => {
      if (innerAnimationRef.current) {
        cancelAnimationFrame(innerAnimationRef.current);
      }
    };
  }, [innerTargetAngle, innerSpinning, spinBoth]); // Dependências mínimas

  // ============================================
  // TAMANHO RESPONSIVO
  // ============================================
  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width >= 1280) {
        setWheelSize(Math.min(900, height - 80));
      } else if (width >= 1024) {
        setWheelSize(Math.min(800, height - 60));
      } else if (width >= 768) {
        setWheelSize(720);
      } else if (height <= 700) {
        setWheelSize(Math.min(width - 8, Math.min(height * 0.52, 340)));
      } else if (height <= 800) {
        setWheelSize(Math.min(width - 8, Math.min(height * 0.55, 400)));
      } else {
        setWheelSize(Math.min(width - 4, 520));
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return (
    <div className="flex flex-col items-center gap-0">
      <div
        className="relative flex items-center justify-center mt-[13px] mb-[13px]"
        style={{ width: wheelSize, height: wheelSize }}
      >
        {/* Pointer */}
        <img
          src={pointerImg}
          alt="Pointer"
          className="absolute z-20 w-16 h-16 md:w-20 md:h-20 object-contain pointer-events-none"
          style={{
            top: "-20px",
            left: "50%",
            transform: `translateX(-50%) rotate(${pointerRotation}deg)`,
            filter: "drop-shadow(0 6px 12px rgba(0, 0, 0, 0.9))",
          }}
        />

        {/* Glow de fundo */}
        <div
          className={cn(
            "absolute rounded-full blur-2xl bg-primary/20 z-0 transition-all duration-300",
            (spinning || innerSpinning) &&
              "animate-pulse scale-110 bg-primary/40",
          )}
          style={{ width: wheelSize, height: wheelSize }}
        />

        {/* Roleta Externa */}
        <img
          src={wheelImage}
          alt="Prize Wheel"
          className={cn(
            "relative z-10 transition-shadow duration-300 rounded-full object-cover select-none",
            showGlow && "wheel-glow",
            isIdle && "wheel-idle-glow",
          )}
          style={{
            width: wheelSize,
            height: wheelSize,
            transform: `rotate(${currentRotationDeg + idleRotation}deg)`,
          }}
          draggable="false"
        />

        {/* Roleta Interna */}
        {wheelType === "small" && (
          <img
            src={innerMoneyWheel}
            alt="Money Wheel"
            className={cn(
              "absolute rounded-full object-cover select-none pointer-events-none transition-shadow duration-300",
              innerShowGlow && "wheel-glow",
            )}
            style={{
              width: wheelSize * 0.38,
              height: wheelSize * 0.38,
              top: "50%",
              left: "50%",
              transform: `translate(-50%, -50%) rotate(${innerWheelRotation}deg)`,
              filter: "drop-shadow(0 4px 12px rgba(0, 0, 0, 0.5))",
              zIndex: 15,
            }}
            draggable="false"
          />
        )}
      </div>
    </div>
  );
}
