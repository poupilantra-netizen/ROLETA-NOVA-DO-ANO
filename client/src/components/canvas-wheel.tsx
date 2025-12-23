import { useRef, useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_selecto_1766445549555.png";
import wheelImageBig from "@assets/imagem_cortada_circular_1766517446565.png";

interface CanvasWheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  targetAngle: number | null;
  wheelType: "big" | "small";
}

export function CanvasWheel({
  items,
  onSpin,
  spinning,
  targetAngle,
  wheelType,
}: CanvasWheelProps) {
  const animationRef = useRef<number | null>(null);
  const currentRotationRef = useRef(0);
  const isAnimatingRef = useRef(false);

  const [wheelSize, setWheelSize] = useState(360);
  const [showGlow, setShowGlow] = useState(false);
  const [pointerTicking, setPointerTicking] = useState(false);
  const [currentRotationDeg, setCurrentRotationDeg] = useState(0);

  const segmentCount = items.length;

  useEffect(() => {
    const updateSize = () => {
      setWheelSize(window.innerWidth >= 768 ? 500 : 320);
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const updateWheelRotation = useCallback((rotation: number) => {
    const rotationDeg = (rotation * 180) / Math.PI;
    setCurrentRotationDeg(rotationDeg);
    currentRotationRef.current = rotation;
  }, []);

  const animationStartRef = useRef(0);
  const animationStartRotationRef = useRef(0);
  const targetRotationRef = useRef(0);

  const easeOutCubic = (t: number): number => {
    return 1 - Math.pow(1 - t, 3);
  };

  const animate = useCallback(
    (timestamp: number) => {
      if (!isAnimatingRef.current) return;

      const elapsed = timestamp - animationStartRef.current;
      const duration = 5000;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      const startRot = animationStartRotationRef.current;
      const targetRot = targetRotationRef.current;
      const current = startRot + (targetRot - startRot) * easedProgress;

      currentRotationRef.current = current;
      updateWheelRotation(current);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        isAnimatingRef.current = false;
        currentRotationRef.current = targetRot;
        updateWheelRotation(targetRot);

        setPointerTicking(false);
        setShowGlow(true);
        setTimeout(() => setShowGlow(false), 1500);
      }
    },
    [updateWheelRotation],
  );

  useEffect(() => {
    if (targetAngle === null || !spinning) return;

    console.log("🎯 Target Angle recebido do backend:", targetAngle);

    // Converte o ângulo alvo para radianos
    const targetAngleRad = (targetAngle * Math.PI) / 180;

    // Rotação atual em radianos
    const current = currentRotationRef.current;

    // Número de voltas completas (6-8 voltas)
    const numSpins = 6 + Math.floor(Math.random() * 3);
    const fullRotations = 2 * Math.PI * numSpins;

    // CORREÇÃO CRÍTICA:
    // O backend envia o ângulo onde o prêmio deve PARAR (relativo ao pointer no topo)
    // Precisamos girar a roda PARA TRÁS até esse ângulo
    //
    // Exemplo: se targetAngle = 90° (prêmio às 3h do relógio)
    // A roda precisa girar até que esse setor fique no topo (pointer)
    //
    // Fórmula correta: rotação_final = rotação_atual + voltas_completas + ângulo_alvo
    const finalRotation = current + fullRotations + targetAngleRad;

    console.log("📊 Cálculos:", {
      currentRotationDeg: (current * 180) / Math.PI,
      numSpins,
      targetAngleDeg: targetAngle,
      finalRotationDeg: (finalRotation * 180) / Math.PI,
    });

    animationStartRotationRef.current = current;
    targetRotationRef.current = finalRotation;
    isAnimatingRef.current = true;

    setPointerTicking(true);
    setShowGlow(false);

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    animationRef.current = requestAnimationFrame((timestamp) => {
      animationStartRef.current = timestamp;
      animate(timestamp);
    });

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [targetAngle, spinning, animate]);

  // Calcular posições dos números ao redor da roleta (nos ângulos principais de cada fatia)
  const segmentAngle = 360 / segmentCount; // 45° para 8 fatias
  const numberPositions = Array.from({ length: segmentCount }, (_, i) => {
    // Ângulo principal de cada fatia (0°, 45°, 90°, 135°, etc)
    const angle = i * segmentAngle; 
    const radians = (angle * Math.PI) / 180;
    const radius = wheelSize / 2 + 40; // Posição mais próxima da roleta
    // Começa do topo (ângulo = 0) e vai para baixo
    const x = wheelSize / 2 + radius * Math.sin(radians);
    const y = wheelSize / 2 - radius * Math.cos(radians);
    return { number: i + 1, x, y, angle };
  });

  return (
    <div className="flex flex-col items-center gap-0">
      <div
        className="relative flex items-center justify-center mt-[13px] mb-[13px]"
        style={{ width: wheelSize, height: wheelSize }}
      >
        <img
          src={pointerImg}
          alt="Pointer"
          className={cn(
            "absolute z-20 w-14 h-14 md:w-16 md:h-16 object-contain pointer-events-none",
            pointerTicking && "animate-pointer-tick",
          )}
          style={{
            top: "-28px",
            left: "50%",
            transform: "translateX(-50%)",
            filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8))",
          }}
        />

        <div
          className={cn(
            "absolute rounded-full blur-2xl bg-primary/20 z-0 transition-all duration-300",
            spinning && "animate-pulse scale-110 bg-primary/40",
          )}
          style={{ width: wheelSize, height: wheelSize }}
        />

        <img
          src={wheelImageBig}
          alt="Prize Wheel"
          className={cn(
            "relative z-10 transition-shadow duration-300 rounded-full object-cover select-none",
            showGlow && "wheel-glow",
          )}
          style={{
            width: wheelSize,
            height: wheelSize,
            transform: `rotate(${currentRotationDeg}deg)`,
            overflow: "hidden",
          }}
          draggable="false"
        />

        {/* Números ao redor da roleta */}
        <svg
          className="absolute z-20 pointer-events-none"
          style={{ width: wheelSize + 100, height: wheelSize + 100 }}
          viewBox={`0 0 ${wheelSize + 100} ${wheelSize + 100}`}
        >
          {numberPositions.map((pos) => (
            <g key={pos.number}>
              {/* Círculo de fundo para melhor legibilidade */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r="22"
                fill="rgba(0, 0, 0, 0.7)"
                stroke="rgba(218, 165, 32, 1)"
                strokeWidth="2"
              />
              {/* Número */}
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={wheelSize > 400 ? "24" : "18"}
                fontWeight="bold"
                fill="rgba(218, 165, 32, 1)"
                className="font-sans"
              >
                {pos.number}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
