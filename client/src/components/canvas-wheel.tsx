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
  // Nova props para roleta interna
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
  const [innerWheelRotation, setInnerWheelRotation] = useState(0);
  const [innerCurrentRotationDeg, setInnerCurrentRotationDeg] = useState(0);
  const [innerShowGlow, setInnerShowGlow] = useState(false);
  const idleAnimationRef = useRef<number | null>(null);
  const innerWheelAnimationRef = useRef<number | null>(null);
  const innerAnimationRef = useRef<number | null>(null);
  const innerCurrentRotationRef = useRef(0);
  const isInnerAnimatingRef = useRef(false);
  const innerWheelRotationRef = useRef(0); // Track current visual rotation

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

  // ✅ Animação da roleta interna
  // Se não está girando para um resultado, faz animação idle contínua
  // Se está girando e aguardando resultado, faz animação rápida
  // Se está girando para resultado, usa animação controlada
  useEffect(() => {
    // Se está animando para um resultado específico, não fazer animação idle/rápida
    if (isInnerAnimatingRef.current) {
      if (innerWheelAnimationRef.current) {
        cancelAnimationFrame(innerWheelAnimationRef.current);
        innerWheelAnimationRef.current = null;
      }
      return;
    }

    let startTime: number | null = null;
    
    const animateInnerWheel = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      
      // Se está aguardando resultado (innerSpinning mas sem target), girar RÁPIDO
      // Se está idle, girar devagar
      const speed = innerSpinning ? 500 : 8000; // 0.5s ou 8s por rotação
      const rotation = -(elapsed / speed) * 360;
      const rotationDeg = rotation % 360;
      innerWheelRotationRef.current = rotationDeg; // Update ref for controlled animation
      setInnerWheelRotation(rotationDeg);
      
      innerWheelAnimationRef.current = requestAnimationFrame(animateInnerWheel);
    };
    
    innerWheelAnimationRef.current = requestAnimationFrame(animateInnerWheel);

    return () => {
      if (innerWheelAnimationRef.current) {
        cancelAnimationFrame(innerWheelAnimationRef.current);
      }
    };
  }, [innerSpinning]);

  // ✅ Animação controlada da roleta interna (quando tem target angle)
  useEffect(() => {
    if (innerTargetAngle === null || !innerSpinning) return;

    // Parar animação idle/rápida
    if (innerWheelAnimationRef.current) {
      cancelAnimationFrame(innerWheelAnimationRef.current);
      innerWheelAnimationRef.current = null;
    }

    // Capturar rotação visual atual (da ref, que é atualizada pela animação rápida)
    // Converter para radianos para cálculos
    const currentVisualDeg = innerWheelRotationRef.current;
    const current = (currentVisualDeg * Math.PI) / 180;
    innerCurrentRotationRef.current = current;
    
    const currentDegNormalized = ((currentVisualDeg % 360) + 360) % 360;
    const whereIsNowDeg = (innerTargetAngle + currentDegNormalized) % 360;
    const angleToRotateBackDeg = (360 - whereIsNowDeg) % 360;
    const angleToRotateBackRad = (angleToRotateBackDeg * Math.PI) / 180;

    const numSpins = 5 + Math.floor(Math.random() * 3);
    const fullRotations = 2 * Math.PI * numSpins;
    const finalRotation = current + fullRotations + angleToRotateBackRad;

    const innerAnimStartRef = { current: 0 };
    const innerAnimStartRotRef = { current: current };
    isInnerAnimatingRef.current = true;

    setInnerShowGlow(false);

    const overshootDeg = 30;
    const overshootRad = (overshootDeg * Math.PI) / 180;
    const overshootTarget = finalRotation + overshootRad;
    
    const mainSpinDuration = 4000;
    const bounceBackDuration = 1500;
    const totalDuration = mainSpinDuration + bounceBackDuration;

    const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);

    const startInnerAnimation = (timestamp: number) => {
      if (!isInnerAnimatingRef.current) return;

      const elapsed = timestamp - innerAnimStartRef.current;
      const progress = Math.min(elapsed / totalDuration, 1);

      let currentRotation: number;
      
      if (elapsed < mainSpinDuration) {
        const phase1Progress = elapsed / mainSpinDuration;
        const easedProgress = easeOut(phase1Progress);
        currentRotation = innerAnimStartRotRef.current + (overshootTarget - innerAnimStartRotRef.current) * easedProgress;
      } else {
        const phase2Elapsed = elapsed - mainSpinDuration;
        const phase2Progress = Math.min(phase2Elapsed / bounceBackDuration, 1);
        const easedBounce = phase2Progress < 0.5 
          ? 2 * phase2Progress * phase2Progress 
          : 1 - Math.pow(-2 * phase2Progress + 2, 2) / 2;
        currentRotation = overshootTarget - (overshootRad * easedBounce);
      }

      innerCurrentRotationRef.current = currentRotation;
      const rotationDeg = (currentRotation * 180) / Math.PI;
      setInnerCurrentRotationDeg(rotationDeg);
      setInnerWheelRotation(rotationDeg);

      if (progress < 1) {
        innerAnimationRef.current = requestAnimationFrame(startInnerAnimation);
      } else {
        isInnerAnimatingRef.current = false;
        innerCurrentRotationRef.current = finalRotation;
        const finalDeg = (finalRotation * 180) / Math.PI;
        setInnerCurrentRotationDeg(finalDeg);
        setInnerWheelRotation(finalDeg);
        setInnerShowGlow(true);
        setTimeout(() => setInnerShowGlow(false), 1500);
      }
    };

    innerAnimationRef.current = requestAnimationFrame((timestamp) => {
      innerAnimStartRef.current = timestamp;
      startInnerAnimation(timestamp);
    });

    return () => {
      if (innerAnimationRef.current) {
        cancelAnimationFrame(innerAnimationRef.current);
      }
    };
  }, [innerTargetAngle, innerSpinning]);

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
        // iPhone SE and very small screens - more compact
        setWheelSize(Math.min(width - 8, Math.min(height * 0.52, 340)));
      } else if (height <= 800) {
        // Small phones
        setWheelSize(Math.min(width - 8, Math.min(height * 0.55, 400)));
      } else {
        setWheelSize(Math.min(width - 4, 520));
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
          className="absolute z-20 w-16 h-16 md:w-20 md:h-20 object-contain pointer-events-none"
          style={{
            top: "-20px",
            left: "50%",
            transform: `translateX(-50%) rotate(${pointerRotation}deg)`,
            filter: "drop-shadow(0 6px 12px rgba(0, 0, 0, 0.9))",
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
        
        {/* Roleta Interna de Dinheiro - Apenas na roleta de prêmios (small) */}
        {wheelType === "small" && (
          <img
            src={innerMoneyWheel}
            alt="Money Wheel"
            className={cn(
              "absolute rounded-full object-cover select-none pointer-events-none transition-shadow duration-300",
              innerShowGlow && "wheel-glow"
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
