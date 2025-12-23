// ============================================
// CONFIGURAÇÃO CENTRALIZADA DA ROLETA
// Sincroniza backend e frontend para usar
// exatamente os mesmos ângulos e prêmios
// ============================================

export interface SetorRoleta {
  premio: string;
  valorNumerico: number;
  anguloInicio: number;
  anguloFim: number;
  peso: number;
  index: number;
}

// ROLETA PEQUENA - Prêmios em Dinheiro
// Cada setor cobre 45 graus (360 / 8)
export const SETORES_ROLETA_PEQUENA: SetorRoleta[] = [
  {
    premio: "R$ 0,00",
    valorNumerico: 0,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 40,
    index: 0,
  },
  {
    premio: "R$ 6,00",
    valorNumerico: 600,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 20,
    index: 1,
  },
  {
    premio: "R$ 10,00",
    valorNumerico: 1000,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 15,
    index: 2,
  },
  {
    premio: "R$ 20,00",
    valorNumerico: 2000,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 10,
    index: 3,
  },
  {
    premio: "R$ 50,00",
    valorNumerico: 5000,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 8,
    index: 4,
  },
  {
    premio: "R$ 500,00",
    valorNumerico: 50000,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 4,
    index: 5,
  },
  {
    premio: "R$ 1.000,00",
    valorNumerico: 100000,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 2,
    index: 6,
  },
  {
    premio: "R$ 0,50",
    valorNumerico: 50,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 1,
    index: 7,
  },
];

// ROLETA GRANDE - Prêmios Físicos
// Cada setor cobre 45 graus (360 / 8)
export const SETORES_ROLETA_GRANDE: SetorRoleta[] = [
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
    peso: 2,
    index: 1,
  },
  {
    premio: "Geladeira",
    valorNumerico: 0,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 3,
    index: 2,
  },
  {
    premio: "TV Smart",
    valorNumerico: 0,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 4,
    index: 3,
  },
  {
    premio: "Notebook",
    valorNumerico: 0,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 5,
    index: 4,
  },
  {
    premio: "Playstation",
    valorNumerico: 0,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 6,
    index: 5,
  },
  {
    premio: "Bicicleta elétrica",
    valorNumerico: 0,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 7,
    index: 6,
  },
  {
    premio: "Smartwatch",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 8,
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
  setores: SetorRoleta[]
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
  setores: SetorRoleta[]
): SetorRoleta | null {
  return setores.find((s) => s.premio === premio) || null;
}

// Helper: Sortear prêmio com peso (usado no backend, mas pode ser útil no frontend também)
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
export const SMALL_WHEEL_ITEMS = SETORES_ROLETA_PEQUENA.map((s) => s.premio);
export const BIG_WHEEL_ITEMS = SETORES_ROLETA_GRANDE.map((s) => s.premio);
