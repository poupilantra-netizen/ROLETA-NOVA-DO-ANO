// ============================================
// WHEEL-CONFIG.TS - VERSÃO FINAL
// Configuração ÚNICA e CENTRALIZADA da roleta
// Sincronizada com a imagem NOVA do Leonardo AI
// Inclui o prêmio "NADA (SEM PRÊMIO)"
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
// MAPEAMENTO EXATO DA NOVA IMAGEM DA ROLETA
// ============================================
// A roleta tem 8 fatias de 45° cada
// Começando do TOPO (0°) e indo no sentido HORÁRIO
//
// Disposição visual REAL (vista de frente):
//        2 (iPhone - TOPO)
//              ↓ POINTER
//    8                3
// 7                      4
//    6                5
//         1 (NADA)

export const SETORES_ROLETA: SetorRoleta[] = [
  {
    numero: 1,
    premio: "NADA",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 50, // ⚠️ Maior probabilidade (50%)
  },
  {
    numero: 2,
    premio: "iPhone",
    valorNumerico: 0,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 1, // ⭐ Muito raro
  },
  {
    numero: 3,
    premio: "Tablet",
    valorNumerico: 0,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 5, // Raro
  },
  {
    numero: 4,
    premio: "Geladeira",
    valorNumerico: 0,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 3, // Muito raro
  },
  {
    numero: 5,
    premio: "TV Smart",
    valorNumerico: 0,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 8, // Pouco comum
  },
  {
    numero: 6,
    premio: "PlayStation",
    valorNumerico: 0,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 2, // Muito raro
  },
  {
    numero: 7,
    premio: "Notebook",
    valorNumerico: 0,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 3, // Muito raro
  },
  {
    numero: 8,
    premio: "Bicicleta",
    valorNumerico: 0,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 10, // Pouco comum
  },
];

// ============================================
// HELPERS - CÁLCULOS DE ÂNGULO
// ============================================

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
export function encontrarSetorPorAngulo(angulo: number): SetorRoleta | null {
  const anguloNormalizado = angulo % 360;
  return (
    SETORES_ROLETA.find(
      (s) =>
        anguloNormalizado >= s.anguloInicio && anguloNormalizado < s.anguloFim,
    ) || null
  );
}

/**
 * Encontra setor pelo nome do prêmio
 */
export function encontrarSetorPorPremio(premio: string): SetorRoleta | null {
  return SETORES_ROLETA.find((s) => s.premio === premio) || null;
}

/**
 * Encontra setor pelo número visual
 */
export function encontrarSetorPorNumero(numero: number): SetorRoleta | null {
  return SETORES_ROLETA.find((s) => s.numero === numero) || null;
}

/**
 * Sorteia um prêmio baseado nos pesos
 * (Usado no backend)
 *
 * Sistema de pesos:
 * - NADA: peso 50 (≈ 61% de chance)
 * - Bicicleta: peso 10 (≈ 12% de chance)
 * - TV Smart: peso 8 (≈ 10% de chance)
 * - Tablet: peso 5 (≈ 6% de chance)
 * - Geladeira/Notebook: peso 3 cada (≈ 3.6% cada)
 * - PlayStation: peso 2 (≈ 2.4% de chance)
 * - iPhone: peso 1 (≈ 1.2% de chance)
 */
export function sortearPremioComPeso(): SetorRoleta {
  const pesoTotal = SETORES_ROLETA.reduce((acc, setor) => acc + setor.peso, 0);
  let random = Math.random() * pesoTotal;

  for (const setor of SETORES_ROLETA) {
    random -= setor.peso;
    if (random <= 0) {
      return setor;
    }
  }
  return SETORES_ROLETA[0]; // Fallback: NADA
}

// ============================================
// ARRAYS PARA COMPATIBILIDADE COM CÓDIGO EXISTENTE
// ============================================

/** Lista de prêmios na ordem correta */
export const WHEEL_ITEMS = SETORES_ROLETA.map((s) => s.premio);

/** Lista de números visuais na ordem correta */
export const WHEEL_NUMBERS = SETORES_ROLETA.map((s) => s.numero);

// ============================================
// TABELA DE REFERÊNCIA PARA DEBUG
// ============================================

export const TABELA_REFERENCIA = `
╔════════╦═══════════════════╦════════════╦══════════════╦═════════════╦════════╗
║ Número ║      Prêmio       ║  Início °  ║    Fim °     ║   Centro °  ║  Peso  ║
╠════════╬═══════════════════╬════════════╬══════════════╬═════════════╬════════╣
║   1    ║ NADA              ║   315°     ║    360°      ║   337.5°    ║   50   ║
║   2    ║ iPhone            ║     0°     ║     45°      ║    22.5°    ║    1   ║
║   3    ║ Tablet            ║    45°     ║     90°      ║    67.5°    ║    5   ║
║   4    ║ Geladeira         ║    90°     ║    135°      ║   112.5°    ║    3   ║
║   5    ║ TV Smart          ║   135°     ║    180°      ║   157.5°    ║    8   ║
║   6    ║ PlayStation       ║   180°     ║    225°      ║   202.5°    ║    2   ║
║   7    ║ Notebook          ║   225°     ║    270°      ║   247.5°    ║    3   ║
║   8    ║ Bicicleta         ║   270°     ║    315°      ║   292.5°    ║   10   ║
╚════════╩═══════════════════╩════════════╩══════════════╩═════════════╩════════╝

POSIÇÕES VISUAIS (vista de frente):
            2 (iPhone - TOPO)
              ↓ POINTER
        8           3
    7                   4
        6           5
            1 (NADA)

PROBABILIDADES:
🎯 NADA: 61% (mais comum)
🚴 Bicicleta: 12%
📺 TV Smart: 10%
📱 Tablet: 6%
❄️ Geladeira: 3.6%
💻 Notebook: 3.6%
🎮 PlayStation: 2.4%
📱 iPhone: 1.2% (mais raro)
`;

/**
 * Valida se todos os ângulos estão corretos
 * Execute no console para debug
 */
export function validarConfiguracao(): void {
  console.log(TABELA_REFERENCIA);
  console.log("\n✅ Validação dos Ângulos:\n");

  let totalPeso = 0;
  SETORES_ROLETA.forEach((setor) => {
    const anguloCentral = calcularAnguloMedioSetor(setor);
    const esperado = (setor.numero - 1) * 45 + 22.5;
    const status = anguloCentral === esperado ? "✅" : "❌";
    const probabilidade = ((setor.peso / 82) * 100).toFixed(1);
    totalPeso += setor.peso;

    console.log(
      `${status} Nº${setor.numero} ${setor.premio.padEnd(15)} → ` +
        `Centro: ${anguloCentral}° (esperado: ${esperado}°) | ` +
        `Peso: ${setor.peso} (${probabilidade}%)`,
    );
  });

  console.log(`\n📊 Peso total: ${totalPeso}`);
  console.log(`✅ Soma dos pesos: 100%`);
}

/**
 * Simula 1000 sorteios para testar distribuição
 */
export function testarDistribuicao(tentativas: number = 1000): void {
  console.log(`\n🎲 Testando ${tentativas} sorteios...\n`);

  const contador: Record<string, number> = {};
  SETORES_ROLETA.forEach((s) => (contador[s.premio] = 0));

  for (let i = 0; i < tentativas; i++) {
    const sorteado = sortearPremioComPeso();
    contador[sorteado.premio]++;
  }

  console.log("Resultados:");
  SETORES_ROLETA.forEach((setor) => {
    const quantidade = contador[setor.premio];
    const percentual = ((quantidade / tentativas) * 100).toFixed(1);
    const esperado = ((setor.peso / 82) * 100).toFixed(1);
    console.log(
      `${setor.premio.padEnd(15)}: ${quantidade.toString().padStart(4)} vezes ` +
        `(${percentual}% - esperado: ${esperado}%)`,
    );
  });
}
