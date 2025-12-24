// ============================================
// WHEEL-CONFIG.TS - DUAS ROLETAS
// Configuração centralizada: Prêmios Físicos + Dinheiro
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
// ============================================
export const SETORES_ROLETA_SMALL: SetorRoleta[] = [
  {
    numero: 1,
    premio: "NADA",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 100,
  },
  {
    numero: 2,
    premio: "iPhone",
    valorNumerico: 700000,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 0,
  },
  {
    numero: 3,
    premio: "Esmalte de unha",
    valorNumerico: 300,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 0,
  },
  {
    numero: 4,
    premio: "Geladeira",
    valorNumerico: 300000,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 0,
  },
  {
    numero: 5,
    premio: "TV Smart",
    valorNumerico: 250000,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 0,
  },
  {
    numero: 6,
    premio: "PlayStation",
    valorNumerico: 400000,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 0,
  },
  {
    numero: 7,
    premio: "Fone de ouvido",
    valorNumerico: 1000,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 0,
  },
  {
    numero: 8,
    premio: "Bicicleta",
    valorNumerico: 120000,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 0,
  },
];

// ============================================
// ROLETA BIG - PRÊMIOS EM DINHEIRO
// ============================================
export const SETORES_ROLETA_BIG: SetorRoleta[] = [
  {
    numero: 1,
    premio: "R$ 0,50",
    valorNumerico: 50,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 40,
  },
  {
    numero: 2,
    premio: "R$ 3",
    valorNumerico: 300,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 20,
  },
  {
    numero: 3,
    premio: "R$ 6",
    valorNumerico: 600,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 15,
  },
  {
    numero: 4,
    premio: "R$ 10",
    valorNumerico: 1000,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 10,
  },
  {
    numero: 5,
    premio: "R$ 50",
    valorNumerico: 5000,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 8,
  },
  {
    numero: 6,
    premio: "R$ 100",
    valorNumerico: 10000,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 3,
  },
  {
    numero: 7,
    premio: "R$ 500",
    valorNumerico: 50000,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 2,
  },
  {
    numero: 8,
    premio: "R$ 1.000",
    valorNumerico: 100000,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 2,
  },
];

// ============================================
// HELPERS - SELEÇÃO POR TIPO
// ============================================

/**
 * Retorna os setores corretos baseado no tipo de roleta
 */
export function getSetoresByType(wheelType: "small" | "big"): SetorRoleta[] {
  return wheelType === "big" ? SETORES_ROLETA_BIG : SETORES_ROLETA_SMALL;
}

/**
 * Calcula o ângulo CENTRAL de um setor
 * Este é o ângulo que o backend deve retornar
 */
export function calcularAnguloMedioSetor(setor: SetorRoleta): number {
  return (setor.anguloInicio + setor.anguloFim) / 2;
}

/**
 * Encontra qual setor está em determinado ângulo
 */
export function encontrarSetorPorAngulo(
  angulo: number,
  wheelType: "small" | "big" = "small",
): SetorRoleta | null {
  const setores = getSetoresByType(wheelType);
  const anguloNormalizado = angulo % 360;
  return (
    setores.find(
      (s) =>
        anguloNormalizado >= s.anguloInicio && anguloNormalizado < s.anguloFim,
    ) || null
  );
}

/**
 * Encontra setor pelo nome do prêmio
 */
export function encontrarSetorPorPremio(
  premio: string,
  wheelType: "small" | "big" = "small",
): SetorRoleta | null {
  const setores = getSetoresByType(wheelType);
  return setores.find((s) => s.premio === premio) || null;
}

/**
 * Encontra setor pelo número visual
 */
export function encontrarSetorPorNumero(
  numero: number,
  wheelType: "small" | "big" = "small",
): SetorRoleta | null {
  const setores = getSetoresByType(wheelType);
  return setores.find((s) => s.numero === numero) || null;
}

/**
 * Sorteia um prêmio baseado nos pesos
 */
export function sortearPremioComPeso(
  wheelType: "small" | "big" = "small",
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
// ============================================

let dynamicWeightsSmall: { numero: number; peso: number }[] = SETORES_ROLETA_SMALL.map(s => ({
  numero: s.numero,
  peso: s.peso,
}));

let dynamicWeightsBig: { numero: number; peso: number }[] = SETORES_ROLETA_BIG.map(s => ({
  numero: s.numero,
  peso: s.peso,
}));

/**
 * Obtém os setores com pesos dinâmicos
 */
export function getSetoresComPesosDinamicos(wheelType: "small" | "big"): SetorRoleta[] {
  const baseSetores = wheelType === "big" ? SETORES_ROLETA_BIG : SETORES_ROLETA_SMALL;
  const dynamicWeights = wheelType === "big" ? dynamicWeightsBig : dynamicWeightsSmall;
  
  return baseSetores.map(setor => {
    const dynamicWeight = dynamicWeights.find(w => w.numero === setor.numero);
    return {
      ...setor,
      peso: dynamicWeight?.peso ?? setor.peso,
    };
  });
}

/**
 * Atualiza os pesos dinâmicos de uma roleta
 */
export function atualizarPesosDinamicos(
  wheelType: "small" | "big",
  weights: { numero: number; peso: number }[]
): void {
  if (wheelType === "small") {
    dynamicWeightsSmall = weights.map(w => ({ numero: w.numero, peso: w.peso }));
  } else {
    dynamicWeightsBig = weights.map(w => ({ numero: w.numero, peso: w.peso }));
  }
  console.log(`✅ Pesos atualizados para roleta ${wheelType.toUpperCase()}:`, weights);
}

/**
 * Obtém os pesos dinâmicos atuais
 */
export function getPesosDinamicos(wheelType: "small" | "big"): { numero: number; peso: number }[] {
  return wheelType === "big" ? dynamicWeightsBig : dynamicWeightsSmall;
}

/**
 * Sorteia um prêmio usando pesos dinâmicos
 */
export function sortearPremioComPesoDinamico(
  wheelType: "small" | "big" = "small",
): SetorRoleta {
  const setores = getSetoresComPesosDinamicos(wheelType);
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

/**
 * Sorteia um prêmio para usuários DEMO com chances aumentadas
 * @param wheelType Tipo da roleta
 * @param multiplicador Multiplicador de chances (100 = normal, 300 = 3x, etc)
 * @returns Setor sorteado
 */
export function sortearPremioDemo(
  wheelType: "small" | "big",
  multiplicador: number = 300
): SetorRoleta {
  const setoresBase = getSetoresComPesosDinamicos(wheelType);
  
  // Ajustar pesos para DEMO baseado no multiplicador
  const setoresDemo = setoresBase.map(setor => {
    if (setor.premio === "NADA") {
      // Reduz NADA: quanto maior o multiplicador, menor o peso de NADA
      const fatorReducao = 100 / multiplicador; // Ex: 300 → 0.33
      return { ...setor, peso: Math.max(1, Math.floor(setor.peso * fatorReducao)) };
    } else if (setor.peso > 0) {
      // Aumenta prêmios existentes
      const fatorAumento = multiplicador / 100; // Ex: 300 → 3x
      return { ...setor, peso: Math.ceil(setor.peso * fatorAumento) };
    } else {
      // Ativa prêmios com peso 0 para DEMO
      const fatorAumento = multiplicador / 100;
      return { ...setor, peso: Math.max(10, Math.ceil(15 * fatorAumento)) };
    }
  });

  const pesoTotal = setoresDemo.reduce((acc, setor) => acc + setor.peso, 0);
  let random = Math.random() * pesoTotal;

  for (const setor of setoresDemo) {
    random -= setor.peso;
    if (random <= 0) {
      // Retorna o setor original para manter ângulos corretos
      return setoresBase.find(s => s.numero === setor.numero) || setor;
    }
  }
  return setoresBase[0]; // Fallback
}

/**
 * Calcula probabilidades ajustadas para DEMO
 */
export function calcularProbabilidadesDemo(
  wheelType: "small" | "big",
  multiplicador: number = 300
): { premio: string; pesoOriginal: number; peso: number; probabilidadeOriginal: number; probabilidade: number }[] {
  const setoresBase = getSetoresComPesosDinamicos(wheelType);
  const pesoTotalOriginal = setoresBase.reduce((acc, s) => acc + s.peso, 0);
  
  const setoresDemo = setoresBase.map(setor => {
    if (setor.premio === "NADA") {
      const fatorReducao = 100 / multiplicador;
      return { ...setor, peso: Math.max(1, Math.floor(setor.peso * fatorReducao)) };
    } else if (setor.peso > 0) {
      const fatorAumento = multiplicador / 100;
      return { ...setor, peso: Math.ceil(setor.peso * fatorAumento) };
    } else {
      const fatorAumento = multiplicador / 100;
      return { ...setor, peso: Math.max(10, Math.ceil(15 * fatorAumento)) };
    }
  });
  
  const pesoTotalDemo = setoresDemo.reduce((acc, s) => acc + s.peso, 0);
  
  return setoresBase.map((setor, index) => {
    const setorDemo = setoresDemo[index];
    return {
      premio: setor.premio,
      pesoOriginal: setor.peso,
      probabilidadeOriginal: pesoTotalOriginal > 0 ? (setor.peso / pesoTotalOriginal) * 100 : 0,
      peso: setorDemo.peso,
      probabilidade: pesoTotalDemo > 0 ? (setorDemo.peso / pesoTotalDemo) * 100 : 0,
    };
  });
}

// ============================================
// ARRAYS PARA COMPATIBILIDADE
// ============================================

/** Lista de prêmios SMALL na ordem correta */
export const WHEEL_ITEMS_SMALL = SETORES_ROLETA_SMALL.map((s) => s.premio);

/** Lista de prêmios BIG na ordem correta */
export const WHEEL_ITEMS_BIG = SETORES_ROLETA_BIG.map((s) => s.premio);

/** Compatibilidade com código antigo */
export const WHEEL_ITEMS = WHEEL_ITEMS_SMALL;
export const SETORES_ROLETA = SETORES_ROLETA_SMALL;
