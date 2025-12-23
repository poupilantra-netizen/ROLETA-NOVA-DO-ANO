import { useRef, useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_selecto_1766445549555.png";
import wheelImageBig from "@assets/imagem_cortada_circular_(2)_1766519499929.png";
import { SETORES_ROLETA } from "@shared/wheel-config";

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
  const [pointerRotation, setPointerRotation] = useState(0);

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

    // ✅ CORREÇÃO CRÍTICA DA ANIMAÇÃO
    // O backend envia o ângulo onde o PRÊMIO ESTÁ na roleta (ex: 292.5° para Notebook)
    // O pointer está no TOPO (0°)
    // Para colocar o prêmio no topo, INVERTEMOS o ângulo
    
    // Converter ângulo alvo para radianos
    const targetAngleRad = (targetAngle * Math.PI) / 180;

    // Rotação atual em radianos
    const current = currentRotationRef.current;

    // Voltas completas (6-8)
    const numSpins = 6 + Math.floor(Math.random() * 3);
    const fullRotations = 2 * Math.PI * numSpins;

    // ✅ FÓRMULA CORRETA:
    // O backend envia o ângulo VISUAL do prêmio na roleta
    // Ex: NADA está visualmente em 22.5° → backend envia 22.5°
    // Para colocar NADA no topo (pointer), girar DIRETO para 22.5°
    // 
    // A roleta começa com NADA visualmente no topo
    // Cada grau que roda, muda qual setor fica no topo
    // Então: girar para o ângulo que o backend envia = colocar aquele prêmio no topo
    
    const finalRotation = current + fullRotations + targetAngleRad;

    console.log("📊 Cálculos da Animação:", {
      currentRotationDeg: (current * 180) / Math.PI,
      numSpins,
      targetAngleDeg: targetAngle,
      finalRotationDeg: (finalRotation * 180) / Math.PI,
      direction: "rotate directly to target angle",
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

  // ✅ Animação do pointer tick - 100% JavaScript (sem conflito com CSS)
  useEffect(() => {
    if (!pointerTicking) {
      setPointerRotation(0);
      return;
    }

    let tickFrame: number | null = null;
    const tickAnimation = () => {
      const elapsed = Date.now() % 160; // Ciclo de 160ms
      const progress = elapsed / 160;
      const rotation = Math.sin(progress * Math.PI * 2) * 8; // ±8 graus
      setPointerRotation(rotation);
      tickFrame = requestAnimationFrame(tickAnimation);
    };

    tickFrame = requestAnimationFrame(tickAnimation);

    return () => {
      if (tickFrame !== null) cancelAnimationFrame(tickFrame);
    };
  }, [pointerTicking]);

  // ============================================
  // ✅ POSICIONAMENTO CORRETO DOS NÚMEROS
  // Baseado na análise da imagem real
  // ============================================
  const numberPositions = SETORES_ROLETA.map((setor) => {
    // Ângulo central do setor (ex: NADA = 22.5°)
    const sectorCenterDeg = (setor.anguloInicio + setor.anguloFim) / 2;

    // ✅ CORREÇÃO: Converter para sistema de coordenadas da tela
    // Na tela: 0° = topo, sentido horário
    // Precisamos ajustar para que número 1 fique no topo
    const angleRad = (sectorCenterDeg * Math.PI) / 180;

    // Distância do centro (fora da roleta)
    const radius = wheelSize / 2 + 40;

    // ✅ Calcular posição X, Y corretamente
    // x aumenta para direita, y aumenta para baixo
    const x = wheelSize / 2 + radius * Math.sin(angleRad);
    const y = wheelSize / 2 - radius * Math.cos(angleRad);

    return {
      numero: setor.numero,
      premio: setor.premio,
      x,
      y,
      angleDeg: sectorCenterDeg,
    };
  });

  return (
    <div className="flex flex-col items-center gap-0">
      <div
        className="relative flex items-center justify-center mt-[13px] mb-[13px]"
        style={{ width: wheelSize, height: wheelSize }}
      >
        {/* Pointer fixo no topo - animação 100% JavaScript */}
        <img
          src={pointerImg}
          alt="Pointer"
          className="absolute z-20 w-14 h-14 md:w-16 md:h-16 object-contain pointer-events-none"
          style={{
            top: "-28px",
            left: "50%",
            transform: `translateX(-50%) rotate(${pointerRotation}deg)`,
            filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8))",
          }}
        />

        {/* Glow effect de fundo */}
        <div
          className={cn(
            "absolute rounded-full blur-2xl bg-primary/20 z-0 transition-all duration-300",
            spinning && "animate-pulse scale-110 bg-primary/40",
          )}
          style={{ width: wheelSize, height: wheelSize }}
        />

        {/* Imagem da roleta (gira) */}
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

        {/* Números ao redor da roleta (fixos, não giram) */}
        <div
          className="absolute z-20 pointer-events-none"
          style={{
            width: wheelSize + 100,
            height: wheelSize + 100,
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
          }}
        >
          {numberPositions.map((pos) => (
            <div
              key={pos.numero}
              className="absolute"
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                transform: "translate(-50%, -50%)",
              }}
            >
              {/* Círculo de fundo */}
              <div
                className="flex items-center justify-center"
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  backgroundColor: "rgba(0, 0, 0, 0.85)",
                  border: "2px solid rgba(218, 165, 32, 1)",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.5)",
                }}
              >
                {/* Número */}
                <span
                  className="font-bold font-sans select-none"
                  style={{
                    fontSize: wheelSize > 400 ? "24px" : "18px",
                    color: "rgba(218, 165, 32, 1)",
                    textShadow: "0 2px 4px rgba(0, 0, 0, 0.8)",
                  }}
                >
                  {pos.numero}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
