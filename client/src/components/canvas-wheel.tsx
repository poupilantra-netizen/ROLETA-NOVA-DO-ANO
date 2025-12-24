import { useRef, useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_selecto_1766445549555.png";
import wheelImageSmall from "@assets/imagem_cortada_circular_(4)_1766536326452.png";
import wheelImageBig from "@assets/imagem_cortada_circular_(3)_1766531744721.png";
import { getSetoresByType } from "@shared/wheel-config";

interface CanvasWheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  targetAngle: number | null;
  wheelType: "big" | "small";
  isActive?: boolean;
}

export function CanvasWheel({
  items,
  onSpin,
  spinning,
  targetAngle,
  wheelType,
  isActive = true,
}: CanvasWheelProps) {
  const animationRef = useRef<number | null>(null);
  const currentRotationRef = useRef(0);
  const isAnimatingRef = useRef(false);

  const [wheelSize, setWheelSize] = useState(360);
  const [showGlow, setShowGlow] = useState(false);
  const [pointerTicking, setPointerTicking] = useState(false);
  const [currentRotationDeg, setCurrentRotationDeg] = useState(0);
  const [pointerRotation, setPointerRotation] = useState(0);
  const [isIdle, setIsIdle] = useState(true);
  const [idleRotation, setIdleRotation] = useState(0);
  const [animationComplete, setAnimationComplete] = useState(false);
  const idleAnimationRef = useRef<number | null>(null);

  // ✅ Selecionar imagem correta baseado em wheelType
  const wheelImage = wheelType === "big" ? wheelImageBig : wheelImageSmall;

  // ✅ Controlar estado idle (quando a roleta não está girando)
  useEffect(() => {
    const shouldBeIdle = !spinning && !isAnimatingRef.current && targetAngle === null;
    setIsIdle(shouldBeIdle);
  }, [spinning, targetAngle, animationComplete]);

  // ✅ Forçar retorno ao idle quando targetAngle volta a ser null (modal fechou)
  useEffect(() => {
    if (targetAngle === null && !spinning) {
      // Pequeno delay para garantir que a animação terminou
      const timer = setTimeout(() => {
        isAnimatingRef.current = false;
        setIsIdle(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [targetAngle, spinning]);

  // ✅ Animação Idle - Movimento suave quando parado
  useEffect(() => {
    if (!isIdle) {
      if (idleAnimationRef.current) {
        cancelAnimationFrame(idleAnimationRef.current);
        idleAnimationRef.current = null;
      }
      setIdleRotation(0);
      return;
    }

    let startTime: number | null = null;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      
      // Ciclo de 5 segundos (5000ms)
      const progress = (elapsed % 5000) / 5000;
      
      // Movimento suave de -17.5° a +17.5° (total 35°)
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
  }, [isIdle]);

  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width >= 1280) {
        setWheelSize(Math.min(680, height - 200));
      } else if (width >= 1024) {
        setWheelSize(Math.min(600, height - 180));
      } else if (width >= 768) {
        setWheelSize(520);
      } else {
        setWheelSize(Math.min(380, width - 20));
      }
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

  useEffect(() => {
    if (targetAngle === null || !spinning || !isActive) return;

    console.log("🎯 Target Angle recebido do backend:", targetAngle);

    // ✅ CORREÇÃO CRÍTICA: Contabilizar a rotação acumulada
    // Rotação atual em graus e radianos
    const current = currentRotationRef.current;
    const currentDeg = (current * 180) / Math.PI;

    // Normalizar rotação atual entre 0-360°
    const currentDegNormalized = ((currentDeg % 360) + 360) % 360;

    // ✅ ONDE ESTÁ O PRÊMIO AGORA NA TELA?
    // Exemplo: NADA está em 22.5° do círculo
    //          A roleta já rotacionou 22.5°
    //          Então NADA está visualmente em 22.5° + 22.5° = 45° na tela
    const whereIsNowDeg = (targetAngle + currentDegNormalized) % 360;

    // ✅ QUANTO GIRAR PARA TRAZER AO TOPO?
    // Se está em 45°, preciso girar 360 - 45 = 315° para trazer ao topo (0°)
    const angleToRotateBackDeg = (360 - whereIsNowDeg) % 360;
    const angleToRotateBackRad = (angleToRotateBackDeg * Math.PI) / 180;

    // Voltas completas (6-8)
    const numSpins = 6 + Math.floor(Math.random() * 3);
    const fullRotations = 2 * Math.PI * numSpins;

    // Calcular rotação final
    const finalRotation = current + fullRotations + angleToRotateBackRad;

    console.log("📊 Cálculos da Animação:", {
      currentRotationDeg: currentDeg,
      currentNormalizedDeg: currentDegNormalized,
      whereIsNowDeg: whereIsNowDeg,
      angleToRotateBackDeg: angleToRotateBackDeg,
      numSpins,
      targetAngleDeg: targetAngle,
      finalRotationDeg: (finalRotation * 180) / Math.PI,
      direction: "rotate considering current position",
    });

    animationStartRotationRef.current = current;
    targetRotationRef.current = finalRotation;
    isAnimatingRef.current = true;

    setPointerTicking(true);
    setShowGlow(false);

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    // ✅ Efeito "Near Miss" - vai 40° além e depois volta
    const overshootDeg = 40;
    const overshootRad = (overshootDeg * Math.PI) / 180;
    const overshootTarget = finalRotation + overshootRad;
    
    // Fases da animação:
    // Fase 1: Spin principal até o overshoot
    // Fase 2: Volta lenta e dramática do overshoot para o prêmio
    const mainSpinDuration = 4500; // 4.5s para o spin principal
    const bounceBackDuration = 1800; // 1.8s para voltar lentamente (mais dramático)
    const totalDuration = mainSpinDuration + bounceBackDuration;

    // Iniciar a animação com efeito near miss
    const startAnimation = (timestamp: number) => {
      if (!isAnimatingRef.current) return;

      const elapsed = timestamp - animationStartRef.current;
      const progress = Math.min(elapsed / totalDuration, 1);

      let currentRotation: number;
      
      if (elapsed < mainSpinDuration) {
        // Fase 1: Spin principal até o overshoot
        const phase1Progress = elapsed / mainSpinDuration;
        const easedProgress = easeOutCubic(phase1Progress);
        const startRot = animationStartRotationRef.current;
        currentRotation = startRot + (overshootTarget - startRot) * easedProgress;
      } else {
        // Fase 2: Volta suave do overshoot para o prêmio real
        const phase2Elapsed = elapsed - mainSpinDuration;
        const phase2Progress = Math.min(phase2Elapsed / bounceBackDuration, 1);
        // Easing suave para a volta (ease-in-out)
        const easedBounce = phase2Progress < 0.5 
          ? 2 * phase2Progress * phase2Progress 
          : 1 - Math.pow(-2 * phase2Progress + 2, 2) / 2;
        currentRotation = overshootTarget - (overshootRad * easedBounce);
      }

      currentRotationRef.current = currentRotation;
      updateWheelRotation(currentRotation);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(startAnimation);
      } else {
        isAnimatingRef.current = false;
        currentRotationRef.current = finalRotation;
        updateWheelRotation(finalRotation);

        setPointerTicking(false);
        setPointerRotation(0);
        setShowGlow(true);
        setTimeout(() => setShowGlow(false), 1500);
        
        // ✅ Forçar atualização do estado idle quando animação termina
        setAnimationComplete(prev => !prev);
      }
    };

    animationRef.current = requestAnimationFrame((timestamp) => {
      animationStartRef.current = timestamp;
      startAnimation(timestamp);
    });

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [targetAngle, spinning, updateWheelRotation]);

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
  const numberPositions =
    wheelImage === wheelImageBig
      ? [] // BIG não tem números ao redor
      : getSetoresByType(wheelType).map((setor) => {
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
            overflow: "hidden",
          }}
          draggable="false"
        />
        
        {/* Borda externa sólida para esconder imperfeições */}
        <div
          className="absolute z-12 rounded-full pointer-events-none"
          style={{
            width: wheelSize + 12,
            height: wheelSize + 12,
            background: `linear-gradient(135deg, 
              #2a1f0a 0%, 
              #4a3510 25%, 
              #2a1f0a 50%, 
              #4a3510 75%, 
              #2a1f0a 100%
            )`,
            border: '3px solid #c9a962',
            boxShadow: `
              inset 0 2px 4px rgba(255, 215, 0, 0.3),
              inset 0 -2px 4px rgba(0, 0, 0, 0.5),
              0 0 15px rgba(0, 0, 0, 0.8)
            `,
          }}
        />
        
        {/* Borda decorativa girando anti-horário */}
        <div
          className="absolute z-15 rounded-full pointer-events-none wheel-border-spin"
          style={{
            width: wheelSize + 16,
            height: wheelSize + 16,
            background: `conic-gradient(
              from 0deg,
              transparent 0deg,
              rgba(255, 215, 0, 0.7) 20deg,
              rgba(255, 255, 255, 0.3) 40deg,
              transparent 60deg,
              transparent 90deg,
              rgba(255, 215, 0, 0.5) 110deg,
              transparent 130deg,
              transparent 160deg,
              rgba(255, 215, 0, 0.6) 180deg,
              rgba(255, 255, 255, 0.2) 200deg,
              transparent 220deg,
              transparent 250deg,
              rgba(255, 215, 0, 0.5) 270deg,
              transparent 290deg,
              transparent 320deg,
              rgba(255, 215, 0, 0.4) 340deg,
              transparent 360deg
            )`,
            mask: `radial-gradient(circle, transparent ${wheelSize / 2 + 2}px, black ${wheelSize / 2 + 2}px, black ${wheelSize / 2 + 8}px, transparent ${wheelSize / 2 + 8}px)`,
            WebkitMask: `radial-gradient(circle, transparent ${wheelSize / 2 + 2}px, black ${wheelSize / 2 + 2}px, black ${wheelSize / 2 + 8}px, transparent ${wheelSize / 2 + 8}px)`,
          }}
        />
      </div>
    </div>
  );
}
