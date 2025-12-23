import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_selecto_1766445549555.png";

// Map of prize names to their images
const PRIZE_IMAGES: Record<string, string> = {
  "iPhone": "/iphone.jpg",
};

interface CanvasWheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  targetAngle: number | null;
  wheelType: "big" | "small";
}

// Cores da roleta grande - tons de azul/teal elegantes com dourado
const SEGMENT_COLORS_BIG = [
  "#1a365d", // Azul marinho escuro
  "#C9A962", // Dourado champagne
  "#2563a0", // Azul médio
  "#1e6e7a", // Teal escuro
  "#1a4a6e", // Azul petróleo
  "#2d7d8a", // Teal médio
  "#1e3a5f", // Azul escuro
  "#2a6f80", // Teal
];

// Cores da roleta pequena - paleta azul/teal elegante com dourado
const SEGMENT_COLORS_SMALL = [
  "#1a365d", // Azul marinho escuro (R$ 0,00)
  "#C9A962", // Dourado champagne (R$ 6,00)
  "#2563a0", // Azul médio (R$ 10,00)
  "#1e6e7a", // Teal escuro (R$ 20,00)
  "#1a4a6e", // Azul petróleo (R$ 50,00)
  "#2d7d8a", // Teal médio (R$ 500,00)
  "#1e3a5f", // Azul escuro (R$ 1.000,00)
  "#2a6f80", // Teal (R$ 0,50)
];

export function CanvasWheel({
  items,
  onSpin,
  spinning,
  targetAngle,
  wheelType,
}: CanvasWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const currentRotationRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const loadedImagesRef = useRef<Record<string, HTMLImageElement>>({});

  const [canvasSize, setCanvasSize] = useState(360);
  const [showGlow, setShowGlow] = useState(false);
  const [pointerTicking, setPointerTicking] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Load prize images
  useEffect(() => {
    const imagePromises = Object.entries(PRIZE_IMAGES).map(([name, src]) => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          loadedImagesRef.current[name] = img;
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });
    });
    Promise.all(imagePromises).then(() => setImagesLoaded(true));
  }, []);
  
  // Rotação para centralizar segmento 0 (R$ 0,00) no topo
  // Segmento 0 tem centro em 0*45° - 22.5° = -22.5°
  // Para colocar no topo (ponteiro a -90°): rotação = 0 (já está centralizado)
  const RESET_ROTATION = (-22.5 * Math.PI) / 180;

  const segmentCount = items.length;
  const segmentAngle = (2 * Math.PI) / segmentCount;
  const colors =
    wheelType === "big" ? SEGMENT_COLORS_BIG : SEGMENT_COLORS_SMALL;

  // Ajusta tamanho do canvas baseado na tela - mobile compacto
  useEffect(() => {
    const updateSize = () => {
      setCanvasSize(window.innerWidth >= 768 ? 500 : 320);
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Desenha a roleta
  const drawWheel = useCallback(
    (rotation: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const radius = Math.min(centerX, centerY) - 10;

      // Limpa o canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Salva o estado e aplica rotação
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotation);
      ctx.translate(-centerX, -centerY);

      // Desenha sombra externa
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 5, 0, 2 * Math.PI);
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.filter = "blur(10px)";
      ctx.fill();
      ctx.filter = "none";

      // Desenha os segmentos
      for (let i = 0; i < segmentCount; i++) {
        const startAngle = i * segmentAngle - Math.PI / 2;
        const endAngle = startAngle + segmentAngle;

        // Gradiente radial para cada segmento
        const gradient = ctx.createRadialGradient(
          centerX,
          centerY,
          0,
          centerX,
          centerY,
          radius,
        );
        gradient.addColorStop(0, colors[i % colors.length]);
        gradient.addColorStop(0.7, colors[i % colors.length]);
        gradient.addColorStop(1, shadeColor(colors[i % colors.length], -30));

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        // Borda do segmento - dourado champagne
        ctx.strokeStyle = "rgba(201, 169, 98, 0.6)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Desenha os textos e imagens
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < segmentCount; i++) {
        const angle = i * segmentAngle + segmentAngle / 2 - Math.PI / 2;
        const textRadius = radius * 0.7;
        const x = centerX + Math.cos(angle) * textRadius;
        const y = centerY + Math.sin(angle) * textRadius;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + Math.PI / 2);

        const prizeImage = loadedImagesRef.current[items[i]];
        
        if (prizeImage && wheelType === "big") {
          // Draw image for this prize - bigger and lower
          const imgSize = canvasSize >= 500 ? 65 : 45;
          ctx.drawImage(prizeImage, -imgSize / 2, -imgSize / 2 + 5, imgSize, imgSize);
          
          // Draw text below image
          const fontSize = canvasSize >= 500 ? 10 : 7;
          ctx.font = `bold ${fontSize}px Arial`;
          const textColor = isLightColor(colors[i % colors.length]) ? "#000000" : "#FFFFFF";
          ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
          ctx.fillText(items[i], 1, imgSize / 2 + 12);
          ctx.fillStyle = textColor;
          ctx.fillText(items[i], 0, imgSize / 2 + 11);
        } else {
          // Texto com sombra
          const fontSize = canvasSize >= 500 ? 14 : 10;
          ctx.font = `bold ${fontSize}px Arial`;
          ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
          ctx.fillText(items[i], 1, 1);

          // Cor do texto baseada na cor do segmento
          const textColor = isLightColor(colors[i % colors.length])
            ? "#000000"
            : "#FFFFFF";
          ctx.fillStyle = textColor;
          ctx.fillText(items[i], 0, 0);
        }

        ctx.restore();
      }

      // Círculo central - dourado champagne
      const centerRadius = radius * 0.15;
      const centerGradient = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        centerRadius,
      );
      centerGradient.addColorStop(0, "#D4AF37");
      centerGradient.addColorStop(0.5, "#C9A962");
      centerGradient.addColorStop(1, "#A67C00");

      ctx.beginPath();
      ctx.arc(centerX, centerY, centerRadius, 0, 2 * Math.PI);
      ctx.fillStyle = centerGradient;
      ctx.fill();
      ctx.strokeStyle = "#8B7355";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Borda externa dourada champagne
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = "#C9A962";
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius - 4, 0, 2 * Math.PI);
      ctx.strokeStyle = "rgba(201, 169, 98, 0.4)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    },
    [items, segmentCount, segmentAngle, colors, canvasSize, wheelType, imagesLoaded],
  );

  // Estado da animação
  const animationStartRef = useRef(0);
  const animationStartRotationRef = useRef(0);
  const targetRotationRef = useRef(0);

  // Easing function - ease out cubic para desaceleração suave
  const easeOutCubic = (t: number): number => {
    return 1 - Math.pow(1 - t, 3);
  };

  // Animação simples: gira e para diretamente no alvo
  const animate = useCallback(
    (timestamp: number) => {
      if (!isAnimatingRef.current) return;

      const elapsed = timestamp - animationStartRef.current;
      const duration = 5000; // 5 segundos de animação
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      const startRot = animationStartRotationRef.current;
      const targetRot = targetRotationRef.current;
      const current = startRot + (targetRot - startRot) * easedProgress;

      currentRotationRef.current = current;
      drawWheel(current);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        // Animação completa - para exatamente no alvo
        isAnimatingRef.current = false;
        currentRotationRef.current = targetRot;
        drawWheel(targetRot);
        
        // Para o tick do ponteiro
        setPointerTicking(false);
        
        // Ativa efeito glow final
        setShowGlow(true);
        setTimeout(() => setShowGlow(false), 1500);
        
        console.log("🎯 Animação completa - parou no centro do prêmio");
      }
    },
    [drawWheel],
  );

  // Inicia animação quando recebe targetAngle
  // Backend envia anguloInvertido (0-360°) = onde a roda deve parar
  // 
  // Geometria do Canvas:
  // - Canvas desenha com 0° às 3h (direita), sentido horário
  // - Aplicamos offset de -90° para começar no topo
  // - Ponteiro está fixo no topo
  //
  // Backend (anguloInvertido = 360 - anguloNoSetor):
  // - Se prêmio está em anguloNoSetor, após girar anguloInvertido ele para no ponteiro
  // - Precisamos girar a roda no sentido horário (rotação negativa no canvas)
  useEffect(() => {
    if (targetAngle === null || !spinning) return;

    // Converter ângulo do backend para radianos
    // O backend envia anguloInvertido que é a rotação necessária
    // para o prêmio chegar ao topo (ponteiro)
    const targetAngleRad = (targetAngle * Math.PI) / 180;
    
    // Ajuste: o canvas já tem RESET_ROTATION aplicado (-22.5°)
    // e os segmentos começam no topo. Precisamos compensar.
    const adjustedAngleRad = targetAngleRad - RESET_ROTATION;
    
    const current = currentRotationRef.current;
    const numSpins = 6 + Math.floor(Math.random() * 3); // 6-8 voltas
    const fullRotations = 2 * Math.PI * numSpins;
    
    // A rotação final: girar sentido horário (negativo)
    // = posição atual - voltas completas - ângulo ajustado
    const finalRotation = current - fullRotations - adjustedAngleRad;

    console.log("🎯 Animação:", {
      targetAngle: targetAngle.toFixed(2),
      adjustedAngleDeg: ((adjustedAngleRad * 180) / Math.PI).toFixed(2),
      numSpins,
      finalRotationDeg: ((finalRotation * 180) / Math.PI).toFixed(2),
    });

    // Configura animação
    animationStartRotationRef.current = current;
    targetRotationRef.current = finalRotation;
    isAnimatingRef.current = true;
    
    // Inicia efeito tick no ponteiro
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

  // Desenho inicial com R$ 0,00 centralizado no topo
  useEffect(() => {
    currentRotationRef.current = RESET_ROTATION;
    drawWheel(RESET_ROTATION);
  }, [drawWheel, items, RESET_ROTATION]);

  return (
    <div className="flex flex-col items-center gap-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: canvasSize, height: canvasSize }}
      >
        {/* Ponteiro com efeito tick durante giro */}
        <img
          src={pointerImg}
          alt="Pointer"
          className={cn(
            "absolute z-20 w-14 h-14 md:w-16 md:h-16 object-contain pointer-events-none",
            pointerTicking && "animate-pointer-tick"
          )}
          style={{
            top: "-5px",
            left: "50%",
            transform: "translateX(-50%)",
            filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8))",
          }}
        />

        {/* Glow effect */}
        <div
          className={cn(
            "absolute rounded-full blur-2xl bg-primary/20 z-0 transition-all duration-300",
            spinning && "animate-pulse scale-110 bg-primary/40",
          )}
          style={{ width: canvasSize, height: canvasSize }}
        />

        {/* Canvas da roleta com glow ao parar */}
        <canvas
          ref={canvasRef}
          width={canvasSize}
          height={canvasSize}
          className={cn(
            "relative z-10 transition-all duration-300",
            showGlow && "wheel-glow"
          )}
          style={{
            width: canvasSize,
            height: canvasSize,
          }}
        />
      </div>

      </div>
  );
}

// Funções auxiliares
function shadeColor(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;
  return (
    "#" +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
}

function isLightColor(color: string): boolean {
  const hex = color.replace("#", "");
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 155;
}
