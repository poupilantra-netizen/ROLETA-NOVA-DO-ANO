import { useRef, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/IMG_1665_1775774749025.PNG";
import innerPointerImg from "@assets/gemini-image-2_Pointer_de_roleta_pequeno_e_elegante_formato_tr_1769893162391.png";
import wheelImageSmall from "@assets/imagem_cortada_circular_(7)_1776742675408.png";
import wheelImageBig from "@assets/imagem_cortada_circular_(7)_1776742675408.png";
import innerMoneyWheel from "@assets/imagem_cortada_circular_(8)_1776743153916.png";
import orbitItem0 from "@assets/item_geladeira_frost_free_1776743219355.webp";
import orbitItem1 from "@assets/item_iphone_12_1776743223778.webp";
import orbitItem2 from "@assets/item_playstation_5_1776743227056.webp";
import orbitItem3 from "@assets/100_reais_1776743234333.webp";

const ORBIT_ITEMS = [orbitItem0, orbitItem1, orbitItem2, orbitItem3];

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

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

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
  const [wheelSize, setWheelSize] = useState(360);
  
  const [outerRotationDeg, setOuterRotationDeg] = useState(0);
  const [innerRotationDeg, setInnerRotationDeg] = useState(0);
  const [idleRotation, setIdleRotation] = useState(0);
  const [innerIdleRotation, setInnerIdleRotation] = useState(0);
  const [pointerRotation, setPointerRotation] = useState(0);
  const [showOuterGlow, setShowOuterGlow] = useState(false);
  const [showInnerGlow, setShowInnerGlow] = useState(false);
  
  const outerRotationRef = useRef(0);
  const innerRotationRef = useRef(0);
  const outerAnimFrameRef = useRef<number | null>(null);
  const innerAnimFrameRef = useRef<number | null>(null);
  const idleAnimFrameRef = useRef<number | null>(null);
  const pointerAnimFrameRef = useRef<number | null>(null);
  
  const lastOuterAngleRef = useRef<number | null>(null);
  const lastInnerAngleRef = useRef<number | null>(null);

  const wheelImage = wheelType === "big" ? wheelImageBig : wheelImageSmall;

  // Roleta externa (aro/prêmios físicos): big = 1.25x, small = 1.10x do tamanho base
  const displaySize = wheelType === "big" ? Math.round(wheelSize * 1.25) : Math.round(wheelSize * 1.10);
  // Roleta interna (dinheiro)
  const innerDisplaySize = Math.round(wheelSize * 0.52);

  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width >= 1280) {
        setWheelSize(Math.min(400, height - 220));
      } else if (width >= 1024) {
        setWheelSize(Math.min(350, height - 200));
      } else if (width >= 768) {
        setWheelSize(320);
      } else {
        // Mobile: header(56px) + bottom nav(56px) + button bar(64px) + breathing room(40px) = 216px
        const availableForWheel = Math.floor((height - 216) * 0.85);
        // Also cap by width so wheel doesn't overflow horizontally
        const mobileSize = Math.min(width * 0.85, availableForWheel, 340);
        setWheelSize(mobileSize);
      }
    };
    updateSize();
    // Only update on orientation change, not on every resize (prevents scroll-triggered resizes)
    window.addEventListener("orientationchange", updateSize);
    // Also listen for resize but debounce it
    let resizeTimeout: NodeJS.Timeout;
    const debouncedResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(updateSize, 150);
    };
    window.addEventListener("resize", debouncedResize);
    return () => {
      window.removeEventListener("orientationchange", updateSize);
      window.removeEventListener("resize", debouncedResize);
      clearTimeout(resizeTimeout);
    };
  }, []);

  useEffect(() => {
    const isAnimating = spinning || innerSpinning || targetAngle !== null || innerTargetAngle !== null;
    
    if (isAnimating) {
      if (idleAnimFrameRef.current) {
        cancelAnimationFrame(idleAnimFrameRef.current);
        idleAnimFrameRef.current = null;
      }
      setIdleRotation(0);
      setInnerIdleRotation(0);
      return;
    }
    
    let startTime: number | null = null;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = (elapsed % 5000) / 5000;
      const outerAngle = Math.sin(progress * Math.PI * 2) * 17.5;
      const innerAngle = Math.sin(progress * Math.PI * 2) * -17.5;
      setIdleRotation(outerAngle);
      setInnerIdleRotation(innerAngle);
      idleAnimFrameRef.current = requestAnimationFrame(animate);
    };
    
    idleAnimFrameRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (idleAnimFrameRef.current) {
        cancelAnimationFrame(idleAnimFrameRef.current);
      }
    };
  }, [spinning, innerSpinning, targetAngle, innerTargetAngle]);

  useEffect(() => {
    const shouldTick = spinning || innerSpinning;
    
    if (!shouldTick) {
      setPointerRotation(0);
      if (pointerAnimFrameRef.current) {
        cancelAnimationFrame(pointerAnimFrameRef.current);
        pointerAnimFrameRef.current = null;
      }
      return;
    }
    
    const tickAnimation = () => {
      const elapsed = Date.now() % 160;
      const progress = elapsed / 160;
      const rotation = Math.sin(progress * Math.PI * 2) * 8;
      setPointerRotation(rotation);
      pointerAnimFrameRef.current = requestAnimationFrame(tickAnimation);
    };
    
    pointerAnimFrameRef.current = requestAnimationFrame(tickAnimation);
    
    return () => {
      if (pointerAnimFrameRef.current) {
        cancelAnimationFrame(pointerAnimFrameRef.current);
      }
    };
  }, [spinning, innerSpinning]);

  useEffect(() => {
    if (outerAnimFrameRef.current) {
      cancelAnimationFrame(outerAnimFrameRef.current);
      outerAnimFrameRef.current = null;
    }

    if (targetAngle === null || !spinning) {
      return;
    }
    
    if (lastOuterAngleRef.current === targetAngle) {
      return;
    }
    lastOuterAngleRef.current = targetAngle;

    console.log("🎰 [OUTER] Iniciando animação!", { targetAngle, spinning });

    const current = outerRotationRef.current;
    const currentDegNormalized = ((current % 360) + 360) % 360;
    const whereIsNowDeg = (targetAngle + currentDegNormalized) % 360;
    const rotationNeededDeg = (360 - whereIsNowDeg) % 360;
    const extraSpins = 5 + Math.floor(Math.random() * 3);
    const totalRotationDeg = rotationNeededDeg + (extraSpins * 360);
    const finalRotation = current + totalRotationDeg;

    const overshootDeg = 40;
    const overshootTarget = finalRotation + overshootDeg;

    const mainSpinDuration = 4500;
    const bounceBackDuration = 1800;
    const totalDuration = mainSpinDuration + bounceBackDuration;
    const startTime = performance.now();
    
    setShowOuterGlow(false);

    const animate = (timestamp: number) => {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / totalDuration, 1);
      
      let currentRotation: number;
      
      if (elapsed < mainSpinDuration) {
        const phase1Progress = elapsed / mainSpinDuration;
        const eased = easeOutCubic(phase1Progress);
        currentRotation = current + (overshootTarget - current) * eased;
      } else {
        const phase2Elapsed = elapsed - mainSpinDuration;
        const phase2Progress = Math.min(phase2Elapsed / bounceBackDuration, 1);
        const easedBounce = phase2Progress < 0.5 
          ? 2 * phase2Progress * phase2Progress 
          : 1 - Math.pow(-2 * phase2Progress + 2, 2) / 2;
        currentRotation = overshootTarget - (overshootDeg * easedBounce);
      }
      
      outerRotationRef.current = currentRotation;
      setOuterRotationDeg(currentRotation);
      
      if (progress < 1) {
        outerAnimFrameRef.current = requestAnimationFrame(animate);
      } else {
        console.log("🎰 [OUTER] Animação completa!");
        outerRotationRef.current = finalRotation;
        setOuterRotationDeg(finalRotation);
        setShowOuterGlow(true);
        setTimeout(() => setShowOuterGlow(false), 1500);
      }
    };
    
    outerAnimFrameRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (outerAnimFrameRef.current) {
        cancelAnimationFrame(outerAnimFrameRef.current);
      }
    };
  }, [targetAngle, spinning]);

  useEffect(() => {
    if (innerAnimFrameRef.current) {
      cancelAnimationFrame(innerAnimFrameRef.current);
      innerAnimFrameRef.current = null;
    }

    if (innerTargetAngle === null || innerTargetAngle === undefined || !innerSpinning) {
      return;
    }
    
    if (lastInnerAngleRef.current === innerTargetAngle) {
      return;
    }
    lastInnerAngleRef.current = innerTargetAngle;

    console.log("🎰 [INNER] Iniciando animação!", { innerTargetAngle, innerSpinning });

    const current = innerRotationRef.current;
    const currentDegNormalized = ((current % 360) + 360) % 360;
    const whereIsNowDeg = (innerTargetAngle + currentDegNormalized) % 360;
    const rotationNeededDeg = (360 - whereIsNowDeg) % 360;
    const extraSpins = 5 + Math.floor(Math.random() * 3);
    const totalRotationDeg = rotationNeededDeg + (extraSpins * 360);
    const finalRotation = current + totalRotationDeg;

    const overshootDeg = 40;
    const overshootTarget = finalRotation + overshootDeg;

    const mainSpinDuration = spinBoth ? 4000 : 4500;
    const bounceBackDuration = spinBoth ? 1500 : 1800;
    const totalDuration = mainSpinDuration + bounceBackDuration;
    const startTime = performance.now();
    
    setShowInnerGlow(false);

    const animate = (timestamp: number) => {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / totalDuration, 1);
      
      let currentRotation: number;
      
      if (elapsed < mainSpinDuration) {
        const phase1Progress = elapsed / mainSpinDuration;
        const eased = easeOutCubic(phase1Progress);
        currentRotation = current + (overshootTarget - current) * eased;
      } else {
        const phase2Elapsed = elapsed - mainSpinDuration;
        const phase2Progress = Math.min(phase2Elapsed / bounceBackDuration, 1);
        const easedBounce = phase2Progress < 0.5 
          ? 2 * phase2Progress * phase2Progress 
          : 1 - Math.pow(-2 * phase2Progress + 2, 2) / 2;
        currentRotation = overshootTarget - (overshootDeg * easedBounce);
      }
      
      innerRotationRef.current = currentRotation;
      setInnerRotationDeg(currentRotation);
      
      if (progress < 1) {
        innerAnimFrameRef.current = requestAnimationFrame(animate);
      } else {
        console.log("🎰 [INNER] Animação completa!");
        innerRotationRef.current = finalRotation;
        setInnerRotationDeg(finalRotation);
        setShowInnerGlow(true);
        setTimeout(() => setShowInnerGlow(false), 1500);
      }
    };
    
    innerAnimFrameRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (innerAnimFrameRef.current) {
        cancelAnimationFrame(innerAnimFrameRef.current);
      }
    };
  }, [innerTargetAngle, innerSpinning, spinBoth]);

  useEffect(() => {
    if (!spinning && !innerSpinning && targetAngle === null && innerTargetAngle === null) {
      lastOuterAngleRef.current = null;
      lastInnerAngleRef.current = null;
    }
  }, [spinning, innerSpinning, targetAngle, innerTargetAngle]);

  const isIdle = !spinning && !innerSpinning && targetAngle === null && innerTargetAngle === null;

  return (
    <div className="flex flex-col items-center gap-0">
      <div
        className="relative flex items-center justify-center mt-1 mb-0"
        style={{ width: displaySize, height: displaySize, overflow: 'visible' }}
      >
        <img
          src={pointerImg}
          alt="Pointer"
          className="absolute z-20 w-20 h-20 sm:w-24 sm:h-24 md:w-36 md:h-36 lg:w-44 lg:h-44 object-contain pointer-events-none"
          style={{
            top: "-40px",
            left: "50%",
            transform: `translateX(-50%) rotate(${pointerRotation}deg)`,
            filter: "drop-shadow(0 6px 12px rgba(0, 0, 0, 0.9))",
          }}
        />

        <img
          src={wheelImage}
          alt="Prize Wheel"
          className={cn(
            "absolute z-10 object-contain select-none",
            showOuterGlow && "wheel-glow",
          )}
          style={{
            width: displaySize,
            height: displaySize,
            top: "50%",
            left: "50%",
            transform: `translate(-50%, -50%) rotate(${outerRotationDeg + idleRotation}deg) translateZ(0)`,
            transformOrigin: "center center",
            willChange: "transform",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          draggable="false"
        />

        {/* Itens orbitando na borda da roleta */}
        {wheelType === "small" && (() => {
          const NUM_BALLS = 4;
          const ballSize = Math.round(displaySize * 0.16);
          const radiusPct = 49.5;
          const balls = Array.from({ length: NUM_BALLS }, (_, i) => {
            const angle = (i / NUM_BALLS) * 2 * Math.PI;
            const left = 50 + radiusPct * Math.sin(angle);
            const top  = 50 - radiusPct * Math.cos(angle);
            return { left, top, src: ORBIT_ITEMS[i % ORBIT_ITEMS.length] };
          });
          return (
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: displaySize,
                height: displaySize,
                zIndex: 19,
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  animationName: "orbitSpin",
                  animationDuration: spinning ? "0.7s" : "12s",
                  animationTimingFunction: "linear",
                  animationIterationCount: "infinite",
                  position: "relative",
                }}
              >
                {balls.map(({ left, top, src }, i) => (
                  <img
                    key={i}
                    src={src}
                    draggable="false"
                    style={{
                      position: "absolute",
                      width: ballSize,
                      height: ballSize,
                      left: `${left}%`,
                      top: `${top}%`,
                      transform: "translate(-50%, -50%)",
                      objectFit: "contain",
                      filter: "drop-shadow(0 3px 8px rgba(0,0,0,0.85))",
                      transition: "filter 0.3s ease",
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })()}

        {wheelType === "small" && (
          <>
            <img
              src={innerMoneyWheel}
              alt="Money Wheel"
              className={cn(
                "absolute object-contain select-none pointer-events-none",
                showInnerGlow && "wheel-glow",
                isIdle && "wheel-idle-glow",
              )}
              style={{
                width: innerDisplaySize,
                height: innerDisplaySize,
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: `translate(-50%, -50%) rotate(${innerRotationDeg + innerIdleRotation}deg) translateZ(0)`,
                transformOrigin: "50% 50%",
                filter: "drop-shadow(0 4px 12px rgba(0, 0, 0, 0.5))",
                zIndex: 15,
                margin: 0,
                padding: 0,
              }}
              draggable="false"
            />
            <img
              src={pointerImg}
              alt="Inner Pointer"
              className="absolute pointer-events-none"
              style={{
                width: innerDisplaySize * 0.22,
                height: innerDisplaySize * 0.22,
                top: `calc(50% - ${innerDisplaySize * 0.455}px - ${innerDisplaySize * 0.07}px)`,
                left: "50%",
                transform: `translateX(-50%) rotate(${pointerRotation}deg)`,
                filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.8))",
                zIndex: 16,
              }}
              draggable="false"
            />
          </>
        )}
      </div>
    </div>
  );
}
