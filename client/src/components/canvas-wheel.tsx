import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import pointerImg from "@assets/gemini-image-2_Create_a_standalone_prize_wheel_pointer_selecto_1766445549555.png";

interface CanvasWheelProps {
  items: string[];
  onSpin: () => void;
  spinning: boolean;
  targetAngle: number | null;
  wheelType: "big" | "small";
}

const SEGMENT_COLORS_BIG = [
  "#1E3A5F", // Azul escuro
  "#FFD700", // Dourado
  "#0EA5E9", // Azul claro
  "#FDB931", // Amarelo dourado
  "#1E3A5F", // Azul escuro
  "#FFD700", // Dourado
  "#0EA5E9", // Azul claro
  "#FDB931", // Amarelo dourado
];

const SEGMENT_COLORS_SMALL = [
  "#2D1B4E", // Roxo escuro
  "#FFD700", // Dourado
  "#4C1D95", // Roxo
  "#FDB931", // Amarelo dourado
  "#2D1B4E", // Roxo escuro
  "#FFD700", // Dourado
  "#4C1D95", // Roxo
  "#FDB931", // Amarelo dourado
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
  const targetRotationRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const lastTargetAngleRef = useRef<number | null>(null);

  const [canvasSize, setCanvasSize] = useState(360);

  const segmentCount = items.length;
  const segmentAngle = (2 * Math.PI) / segmentCount;
  const colors =
    wheelType === "big" ? SEGMENT_COLORS_BIG : SEGMENT_COLORS_SMALL;

  // Ajusta tamanho do canvas baseado na tela
  useEffect(() => {
    const updateSize = () => {
      setCanvasSize(window.innerWidth >= 768 ? 500 : 360);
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

        // Borda do segmento
        ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Desenha os textos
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

        ctx.restore();
      }

      // Círculo central
      const centerRadius = radius * 0.15;
      const centerGradient = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        centerRadius,
      );
      centerGradient.addColorStop(0, "#FFD700");
      centerGradient.addColorStop(0.5, "#FDB931");
      centerGradient.addColorStop(1, "#B8860B");

      ctx.beginPath();
      ctx.arc(centerX, centerY, centerRadius, 0, 2 * Math.PI);
      ctx.fillStyle = centerGradient;
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Borda externa dourada
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius - 4, 0, 2 * Math.PI);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    },
    [items, segmentCount, segmentAngle, colors, canvasSize],
  );

  // Estado da animação
  const animationStartRef = useRef(0);
  const animationStartRotationRef = useRef(0);
  const overshootPhaseRef = useRef(false);

  // Easing function - ease out cubic
  const easeOutCubic = (t: number): number => {
    return 1 - Math.pow(1 - t, 3);
  };

  // Animação de rotação com duração fixa
  const animate = useCallback(
    (timestamp: number) => {
      if (!isAnimatingRef.current) return;

      const elapsed = timestamp - animationStartRef.current;
      const duration = overshootPhaseRef.current ? 400 : 5000; // 5s principal, 0.4s retorno
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      const startRot = animationStartRotationRef.current;
      const targetRot = targetRotationRef.current;
      const current = startRot + (targetRot - startRot) * easedProgress;

      currentRotationRef.current = current;
      drawWheel(current);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else if (!overshootPhaseRef.current) {
        // Fase de overshoot concluída, agora volta para posição final
        overshootPhaseRef.current = true;
        animationStartRef.current = timestamp;
        animationStartRotationRef.current = current;
        // Remove o overshoot (volta 35° = ~0.61 rad)
        targetRotationRef.current = targetRotationRef.current + 0.61;
        animationRef.current = requestAnimationFrame(animate);
      } else {
        // Animação completa
        isAnimatingRef.current = false;
        overshootPhaseRef.current = false;
        
        // Debug: posição final da roleta
        const finalPos = currentRotationRef.current;
        const normalizedDeg = ((finalPos * 180 / Math.PI) % 360 + 360) % 360;
        console.log("🎯 Animação completa:", {
          rotaçãoFinalRad: finalPos.toFixed(2),
          posiçãoNormalizada: normalizedDeg.toFixed(1) + "°",
        });
      }
    },
    [drawWheel],
  );

  // Inicia animação quando recebe targetAngle
  useEffect(() => {
    if (targetAngle === null || !spinning) return;
    if (lastTargetAngleRef.current === targetAngle) return;

    lastTargetAngleRef.current = targetAngle;

    console.log(
      "🎯 Canvas wheel - targetAngle recebido do backend:",
      targetAngle,
    );

    // ============================================
    // LÓGICA CORRIGIDA DE ALINHAMENTO
    // ============================================
    // Backend envia: targetAngle em graus (0, 45, 90, 135, 180, 225, 270, 315)
    // Canvas desenha segmentos começando do topo com offset -90°
    //
    // Exemplo: Se backend envia targetAngle = 0° (índice 0)
    // - Segmento 0 está desenhado de -90° a -45° no canvas
    // - Centro do segmento 0 está em -67.5°
    // - Para alinhar com ponteiro (topo = 0°), precisamos girar +67.5°
    //
    // Fórmula: Para cada segmento, o centro está em:
    // canvas_center = (index * 45°) - 90° + 22.5° = (index * 45°) - 67.5°
    //
    // Para alinhar o ponteiro (topo = 0°) com o centro do segmento:
    // rotation_needed = -(canvas_center) = -((targetAngle) - 67.5°)
    // rotation_needed = 67.5° - targetAngle

    const spins = 8 + Math.random() * 3; // 8-11 voltas completas
    const fullRotations = 2 * Math.PI * spins;

    // Converte o targetAngle (graus) para radianos
    const targetRad = (targetAngle * Math.PI) / 180;

    // Offset do canvas: segmentos começam em -90° (-PI/2)
    // Cada segmento tem seu centro deslocado +22.5° do início
    const segmentCenterOffset = (Math.PI / 180) * 22.5; // 22.5° em radianos
    const canvasOffset = -Math.PI / 2; // -90° em radianos

    // Posição do centro do segmento no canvas:
    // - O canvas desenha segmentos começando em -90° (topo)
    // - Cada segmento tem 45° (para 8 segmentos)
    // - O centro do segmento i está em: i*45° - 90° + 22.5°
    const segmentCenterInCanvas = targetRad + canvasOffset + segmentCenterOffset;
    
    // O ponteiro está no TOPO (-90° = -PI/2)
    // Para alinhar o centro do segmento com o ponteiro:
    // rotação_necessária = posição_ponteiro - posição_segmento
    const pointerAngle = -Math.PI / 2; // Ponteiro no topo
    const rotationToAlignWithPointer = pointerAngle - segmentCenterInCanvas;
    
    const overshootRad = 0.61; // ~35° de overshoot
    const finalRotation =
      currentRotationRef.current -
      fullRotations +
      rotationToAlignWithPointer -
      overshootRad;

    console.log("🎯 Alinhamento:", {
      prizeAngle: targetAngle,
      segmentCenter: Math.round((segmentCenterInCanvas * 180) / Math.PI),
      rotationNeeded: Math.round((rotationToAlignWithPointer * 180) / Math.PI),
    });

    // Configura animação
    animationStartRotationRef.current = currentRotationRef.current;
    targetRotationRef.current = finalRotation;
    isAnimatingRef.current = true;
    overshootPhaseRef.current = false;

    // Cancela animação anterior
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    // Inicia com timestamp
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

  // Reset quando termina
  useEffect(() => {
    if (!spinning && targetAngle === null) {
      lastTargetAngleRef.current = null;
    }
  }, [spinning, targetAngle]);

  // Desenho inicial
  useEffect(() => {
    drawWheel(currentRotationRef.current);
  }, [drawWheel, items]);

  return (
    <div className="flex flex-col items-center gap-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: canvasSize, height: canvasSize }}
      >
        {/* Ponteiro */}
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

        {/* Glow effect */}
        <div
          className={cn(
            "absolute rounded-full blur-2xl bg-primary/20 z-0 transition-all duration-300",
            spinning && "animate-pulse scale-110 bg-primary/40",
          )}
          style={{ width: canvasSize, height: canvasSize }}
        />

        {/* Canvas da roleta */}
        <canvas
          ref={canvasRef}
          width={canvasSize}
          height={canvasSize}
          className="relative z-10"
          style={{
            width: canvasSize,
            height: canvasSize,
          }}
        />
      </div>

      <Button
        size="lg"
        variant="casino"
        className="md:hidden inline-flex items-center justify-center whitespace-nowrap ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 font-display tracking-wider uppercase bg-gradient-to-r from-[#FFD700] via-[#FDB931] to-[#FFD700] text-black font-black shadow-[0_0_40px_rgba(255,215,0,1),0_0_60px_rgba(255,215,0,0.6),inset_0_-3px_6px_rgba(0,0,0,0.3)] hover:shadow-[0_0_50px_rgba(255,215,0,1)] hover:scale-[1.05] active:scale-[0.95] transition-all duration-300 border-4 border-yellow-300/80 h-12 px-8 py-4 text-xl rounded-2xl pt-[22px] pb-[22px] mt-[29px] mb-[29px] ml-[0px] mr-[0px] pl-[41px] pr-[41px]"
        onClick={onSpin}
        disabled={spinning}
        data-testid="button-spin"
      >
        {spinning ? "GIRANDO..." : "GIRAR AGORA"}
      </Button>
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
