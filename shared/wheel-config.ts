// ============================================
// WHEEL-CONFIG.TS - TRÊS ROLETAS
// Configuração centralizada: Prêmios Físicos + Dinheiro + Roleta Interna
// ============================================

export interface SetorRoleta {
  numero: number; // Número visual (1-8)
  premio: string; // Nome do prêmio
  valorNumerico: number; // Valor em centavos (0 para prêmios físicos)
  anguloInicio: number; // Início do setor em graus
  anguloFim: number; // Fim do setor em graus
  peso: number; // Peso para sorteio (maior = mais provável)
}

// ============================================
// ROLETA SMALL - PRÊMIOS FÍSICOS
// 8 setores de 45° cada (sentido horário a partir do topo)
// Mapeamento calibrado com a imagem atual da roleta:
// PS5 (0-45°), MOTO HONDA (45-90°), GELADEIRA (90-135°), Máquina de Lavar (135-180°),
// Sanduícheira (180-225°), Kit Wepink (225-270°), iPhone 17 (270-315°), NADA (315-360°)
// ============================================
export const SETORES_ROLETA_SMALL: SetorRoleta[] = [
  {
    numero: 1,
    premio: "PlayStation 5",
    valorNumerico: 450000,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 0,
  },
  {
    numero: 2,
    premio: "MOTO HONDA 150",
    valorNumerico: 2000000,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 5,
  },
  {
    numero: 3,
    premio: "GELADEIRA",
    valorNumerico: 700000,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 15,
  },
  {
    numero: 4,
    premio: "Máquina de Lavar",
    valorNumerico: 200000,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 35,
  },
  {
    numero: 5,
    premio: "Sanduícheira",
    valorNumerico: 20000,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 8,
  },
  {
    numero: 6,
    premio: "Kit Wepink",
    valorNumerico: 15000,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 12,
  },
  {
    numero: 7,
    premio: "iPhone 17",
    valorNumerico: 800000,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 0,
  },
  {
    numero: 8,
    premio: "NADA",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 40,
  },
];

// ============================================
// ROLETA INTERNA (INNER) - PRÊMIOS EM DINHEIRO (Centro da Roleta Prêmios)
// Esta é a roleta pequena que fica no centro da roleta de prêmios físicos
// 6 setores iguais de 60° cada (sentido horário a partir do topo):
// NADA, R$100, R$10, R$1, R$3, R$1.000
// ============================================
export const SETORES_ROLETA_INNER: SetorRoleta[] = [
  {
    numero: 1,
    premio: "NADA",
    valorNumerico: 0,
    anguloInicio: 330,
    anguloFim: 30,
    peso: 50,
  },
  {
    numero: 2,
    premio: "R$ 100",
    valorNumerico: 10000,
    anguloInicio: 30,
    anguloFim: 90,
    peso: 5,
  },
  {
    numero: 3,
    premio: "R$ 10",
    valorNumerico: 1000,
    anguloInicio: 90,
    anguloFim: 150,
    peso: 15,
  },
  {
    numero: 4,
    premio: "R$ 1",
    valorNumerico: 100,
    anguloInicio: 150,
    anguloFim: 210,
    peso: 40,
  },
  {
    numero: 5,
    premio: "R$ 3",
    valorNumerico: 300,
    anguloInicio: 210,
    anguloFim: 270,
    peso: 30,
  },
  {
    numero: 6,
    premio: "R$ 1.000",
    valorNumerico: 100000,
    anguloInicio: 270,
    anguloFim: 330,
    peso: 1,
  },
];

// ============================================
// ROLETA BIG - PRÊMIOS FÍSICOS
// 8 setores de 45° cada (sentido horário a partir do topo)
// Mapeamento calibrado com a imagem atual da roleta:
// PS5 (0-45°), MOTO HONDA (45-90°), GELADEIRA (90-135°), Máquina de Lavar (135-180°),
// Sanduícheira (180-225°), Kit Wepink (225-270°), iPhone 17 (270-315°), NADA (315-360°)
// ============================================
export const SETORES_ROLETA_BIG: SetorRoleta[] = [
  {
    numero: 1,
    premio: "PlayStation 5",
    valorNumerico: 450000,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 0,
  },
  {
    numero: 2,
    premio: "MOTO HONDA 150",
    valorNumerico: 2000000,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 5,
  },
  {
    numero: 3,
    premio: "GELADEIRA",
    valorNumerico: 700000,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 15,
  },
  {
    numero: 4,
    premio: "Máquina de Lavar",
    valorNumerico: 200000,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 35,
  },
  {
    numero: 5,
    premio: "Sanduícheira",
    valorNumerico: 20000,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 8,
  },
  {
    numero: 6,
    premio: "Kit Wepink",
    valorNumerico: 15000,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 12,
  },
  {
    numero: 7,
    premio: "iPhone 17",
    valorNumerico: 800000,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 0,
  },
  {
    numero: 8,
    premio: "NADA",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 40,
  },
];

// ============================================
// HELPERS - SELEÇÃO POR TIPO
// ============================================

/**
 * Retorna os setores corretos baseado no tipo de roleta
 */
export function getSetoresByType(
  wheelType: "small" | "big" | "inner",
): SetorRoleta[] {
  if (wheelType === "big") return SETORES_ROLETA_BIG;
  if (wheelType === "inner") return SETORES_ROLETA_INNER;
  return SETORES_ROLETA_SMALL;
}

/**
 * Calcula o ângulo CENTRAL de um setor
 * Este é o ângulo que o backend deve retornar
 * Lida corretamente com setores que cruzam o 0°/360°
 */
export function calcularAnguloMedioSetor(setor: SetorRoleta): number {
  // Se o setor cruza o 0° (ex: 330° a 30°)
  if (setor.anguloFim < setor.anguloInicio) {
    // Calcula o centro considerando que cruza o 0°
    const totalSpan = 360 - setor.anguloInicio + setor.anguloFim;
    const halfSpan = totalSpan / 2;
    const center = (setor.anguloInicio + halfSpan) % 360;
    return center;
  }
  // Caso normal: setor não cruza o 0°
  return (setor.anguloInicio + setor.anguloFim) / 2;
}

/**
 * Encontra qual setor está em determinado ângulo
 * Lida corretamente com setores que cruzam o 0°/360°
 */
export function encontrarSetorPorAngulo(
  angulo: number,
  wheelType: "small" | "big" | "inner" = "small",
): SetorRoleta | null {
  const setores = getSetoresByType(wheelType);
  const anguloNormalizado = ((angulo % 360) + 360) % 360;

  return (
    setores.find((s) => {
      // Se o setor cruza o 0° (ex: 330° a 30°)
      if (s.anguloFim < s.anguloInicio) {
        return (
          anguloNormalizado >= s.anguloInicio || anguloNormalizado < s.anguloFim
        );
      }
      // Caso normal
      return (
        anguloNormalizado >= s.anguloInicio && anguloNormalizado < s.anguloFim
      );
    }) || null
  );
}

/**
 * Encontra setor pelo nome do prêmio
 */
export function encontrarSetorPorPremio(
  premio: string,
  wheelType: "small" | "big" | "inner" = "small",
): SetorRoleta | null {
  const setores = getSetoresByType(wheelType);
  return setores.find((s) => s.premio === premio) || null;
}

/**
 * Encontra setor pelo número visual
 */
export function encontrarSetorPorNumero(
  numero: number,
  wheelType: "small" | "big" | "inner" = "small",
): SetorRoleta | null {
  const setores = getSetoresByType(wheelType);
  return setores.find((s) => s.numero === numero) || null;
}

/**
 * Sorteia um prêmio baseado nos pesos
 */
export function sortearPremioComPeso(
  wheelType: "small" | "big" | "inner" = "small",
): SetorRoleta {
  const setores = getSetoresByType(wheelType);
  const pesoTotal = setores.reduce((acc, setor) => acc + setor.peso, 0);
  let random = Math.random() * pesoTotal;

  for (const setor of setores) {
    random -= setor.peso;
    if (random <= 0) {
      return setor;
    }
  }
  return setores[0]; // Fallback
}

// ============================================
// PESOS DINÂMICOS (MEMÓRIA DO SERVIDOR)
// Separados por tipo de roleta E tipo de usuário
// ============================================

let dynamicWeightsSmallNormal: { numero: number; peso: number }[] =
  SETORES_ROLETA_SMALL.map((s) => ({
    numero: s.numero,
    peso: s.peso,
  }));

let dynamicWeightsSmallDemo: { numero: number; peso: number }[] =
  SETORES_ROLETA_SMALL.map((s) => ({
    numero: s.numero,
    peso: s.peso,
  }));

let dynamicWeightsBigNormal: { numero: number; peso: number }[] =
  SETORES_ROLETA_BIG.map((s) => ({
    numero: s.numero,
    peso: s.peso,
  }));

let dynamicWeightsBigDemo: { numero: number; peso: number }[] =
  SETORES_ROLETA_BIG.map((s) => ({
    numero: s.numero,
    peso: s.peso,
  }));

let dynamicWeightsInnerNormal: { numero: number; peso: number }[] =
  SETORES_ROLETA_INNER.map((s) => ({
    numero: s.numero,
    peso: s.peso,
  }));

let dynamicWeightsInnerDemo: { numero: number; peso: number }[] =
  SETORES_ROLETA_INNER.map((s) => ({
    numero: s.numero,
    peso: s.peso,
  }));

/**
 * Obtém os setores com pesos dinâmicos
 * @param wheelType Tipo da roleta
 * @param isDemo Se é usuário DEMO
 */
export function getSetoresComPesosDinamicos(
  wheelType: "small" | "big" | "inner",
  isDemo: boolean = false,
): SetorRoleta[] {
  let baseSetores: SetorRoleta[];
  let dynamicWeights: { numero: number; peso: number }[];

  if (wheelType === "big") {
    baseSetores = SETORES_ROLETA_BIG;
    dynamicWeights = isDemo ? dynamicWeightsBigDemo : dynamicWeightsBigNormal;
  } else if (wheelType === "inner") {
    baseSetores = SETORES_ROLETA_INNER;
    dynamicWeights = isDemo
      ? dynamicWeightsInnerDemo
      : dynamicWeightsInnerNormal;
  } else {
    baseSetores = SETORES_ROLETA_SMALL;
    dynamicWeights = isDemo
      ? dynamicWeightsSmallDemo
      : dynamicWeightsSmallNormal;
  }

  return baseSetores.map((setor) => {
    const dynamicWeight = dynamicWeights.find((w) => w.numero === setor.numero);
    return {
      ...setor,
      peso: dynamicWeight?.peso ?? setor.peso,
    };
  });
}

/**
 * Atualiza os pesos dinâmicos de uma roleta
 * @param wheelType Tipo da roleta
 * @param userType Tipo de usuário
 * @param weights Array de pesos
 */
export function atualizarPesosDinamicos(
  wheelType: "small" | "big" | "inner",
  userType: "normal" | "demo",
  weights: { numero: number; peso: number }[],
): void {
  if (wheelType === "small") {
    if (userType === "demo") {
      dynamicWeightsSmallDemo = weights.map((w) => ({
        numero: w.numero,
        peso: w.peso,
      }));
    } else {
      dynamicWeightsSmallNormal = weights.map((w) => ({
        numero: w.numero,
        peso: w.peso,
      }));
    }
  } else if (wheelType === "inner") {
    if (userType === "demo") {
      dynamicWeightsInnerDemo = weights.map((w) => ({
        numero: w.numero,
        peso: w.peso,
      }));
    } else {
      dynamicWeightsInnerNormal = weights.map((w) => ({
        numero: w.numero,
        peso: w.peso,
      }));
    }
  } else {
    if (userType === "demo") {
      dynamicWeightsBigDemo = weights.map((w) => ({
        numero: w.numero,
        peso: w.peso,
      }));
    } else {
      dynamicWeightsBigNormal = weights.map((w) => ({
        numero: w.numero,
        peso: w.peso,
      }));
    }
  }

  console.log(
    `✅ Pesos atualizados: ${wheelType.toUpperCase()}-${userType.toUpperCase()}:`,
    weights,
  );
}

/**
 * Obtém os pesos dinâmicos atuais
 */
export function getPesosDinamicos(
  wheelType: "small" | "big" | "inner",
  userType: "normal" | "demo" = "normal",
): { numero: number; peso: number }[] {
  if (wheelType === "small") {
    return userType === "demo"
      ? dynamicWeightsSmallDemo
      : dynamicWeightsSmallNormal;
  } else if (wheelType === "inner") {
    return userType === "demo"
      ? dynamicWeightsInnerDemo
      : dynamicWeightsInnerNormal;
  } else {
    return userType === "demo"
      ? dynamicWeightsBigDemo
      : dynamicWeightsBigNormal;
  }
}

/**
 * Sorteia um prêmio usando pesos dinâmicos
 * @param wheelType Tipo da roleta
 * @param isDemo Se é usuário DEMO
 */
export function sortearPremioComPesoDinamico(
  wheelType: "small" | "big" | "inner",
  isDemo: boolean = false,
): SetorRoleta {
  const setores = getSetoresComPesosDinamicos(wheelType, isDemo);
  const pesoTotal = setores.reduce((acc, setor) => acc + setor.peso, 0);
  let random = Math.random() * pesoTotal;

  for (const setor of setores) {
    random -= setor.peso;
    if (random <= 0) {
      return setor;
    }
  }
  return setores[0];
}

// ============================================
// ARRAYS PARA COMPATIBILIDADE
// ============================================

/** Lista de prêmios SMALL na ordem correta */
export const WHEEL_ITEMS_SMALL = SETORES_ROLETA_SMALL.map((s) => s.premio);

/** Lista de prêmios BIG na ordem correta */
export const WHEEL_ITEMS_BIG = SETORES_ROLETA_BIG.map((s) => s.premio);

/** Lista de prêmios INNER na ordem correta */
export const WHEEL_ITEMS_INNER = SETORES_ROLETA_INNER.map((s) => s.premio);

/** Compatibilidade com código antigo */
export const WHEEL_ITEMS = WHEEL_ITEMS_SMALL;
export const SETORES_ROLETA = SETORES_ROLETA_SMALL;
