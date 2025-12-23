// ============================================
// CONFIGURAÇÃO CENTRALIZADA DA ROLETA
// Sincroniza backend e frontend para usar
// exatamente os mesmos ângulos e prêmios
// Apenas PRÊMIOS FÍSICOS
// ============================================

export interface SetorRoleta {
  premio: string;
  valorNumerico: number;
  anguloInicio: number;
  anguloFim: number;
  peso: number;
  index: number;
}

// ROLETA ÚNICA - Prêmios Físicos
// Cada setor cobre 45 graus (360 / 8)
// Numeração sincronizada com a imagem da roleta:
// Número 1=iPhone (0°), 2=Tablet (45°), 3=Geladeira (90°), 4=TV Smart (135°)
// 5=PlayStation (180°), 6=Apple Watch (225°), 7=Notebook (270°), 8=Bicicleta (315°)
export const SETORES_ROLETA: SetorRoleta[] = [
  {
    premio: "iPhone",
    valorNumerico: 0,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 1,
    index: 0,
  },
  {
    premio: "Tablet",
    valorNumerico: 0,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 1,
    index: 1,
  },
  {
    premio: "Geladeira",
    valorNumerico: 0,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 1,
    index: 2,
  },
  {
    premio: "TV Smart",
    valorNumerico: 0,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 1,
    index: 3,
  },
  {
    premio: "PlayStation",
    valorNumerico: 0,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 1,
    index: 4,
  },
  {
    premio: "Apple Watch",
    valorNumerico: 0,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 1,
    index: 5,
  },
  {
    premio: "Notebook",
    valorNumerico: 0,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 1,
    index: 6,
  },
  {
    premio: "Bicicleta",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 1,
    index: 7,
  },
];

// Helper: Calcular o ângulo médio de um setor
// Esse é o ângulo que o backend retorna para a roleta parar
export function calcularAnguloMedioSetor(setor: SetorRoleta): number {
  return (setor.anguloInicio + setor.anguloFim) / 2;
}

// Helper: Encontrar o setor pelo ângulo
// Útil no frontend para saber qual prêmio está em qual posição
export function encontrarSetorPorAngulo(
  angulo: number,
  setores: SetorRoleta[] = SETORES_ROLETA
): SetorRoleta | null {
  const anguloNormalizado = angulo % 360;

  for (const setor of setores) {
    if (
      anguloNormalizado >= setor.anguloInicio &&
      anguloNormalizado < setor.anguloFim
    ) {
      return setor;
    }
  }

  return null;
}

// Helper: Encontrar o setor pelo prêmio
export function encontrarSetorPorPremio(
  premio: string,
  setores: SetorRoleta[] = SETORES_ROLETA
): SetorRoleta | null {
  return setores.find((s) => s.premio === premio) || null;
}

// Helper: Sortear prêmio com peso (usado no backend)
export function sortearPremioComPeso(setores: SetorRoleta[]): SetorRoleta {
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

// Para referência no frontend: lista simples dos nomes dos prêmios
export const WHEEL_ITEMS = SETORES_ROLETA.map((s) => s.premio);

// Aliases para compatibilidade (agora todos apontam para os mesmos prêmios físicos)
export const SMALL_WHEEL_ITEMS = WHEEL_ITEMS;
export const BIG_WHEEL_ITEMS = WHEEL_ITEMS;
