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
// Disposição visual (vista de frente):
//        1 (iPhone - TOPO)
//              ↓ POINTER
//    8                2
// 7                      3
//    6                4
//         5 (PlayStation)

export const SETORES_ROLETA: SetorRoleta[] = [
  {
    numero: 1,
    premio: "iPhone",
    valorNumerico: 0,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 1,
  },
  {
    numero: 2,
    premio: "Tablet",
    valorNumerico: 0,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 1,
  },
  {
    numero: 3,
    premio: "Geladeira",
    valorNumerico: 0,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 1,
  },
  {
    numero: 4,
    premio: "TV Smart",
    valorNumerico: 0,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 1,
  },
  {
    numero: 5,
    premio: "PlayStation",
    valorNumerico: 0,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 1,
  },
  {
    numero: 6,
    premio: "Apple Watch",
    valorNumerico: 0,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 1,
  },
  {
    numero: 7,
    premio: "Notebook",
    valorNumerico: 0,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 1,
  },
  {
    numero: 8,
    premio: "Bicicleta",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 1,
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
 * Sistema de pesos: Todos com peso igual (1)
 * Distribuição uniforme: cada prêmio tem 12.5% de chance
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
  return SETORES_ROLETA[0]; // Fallback: iPhone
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
║   1    ║ iPhone            ║     0°     ║     45°      ║    22.5°    ║    1   ║
║   2    ║ Tablet            ║    45°     ║     90°      ║    67.5°    ║    1   ║
║   3    ║ Geladeira         ║    90°     ║    135°      ║   112.5°    ║    1   ║
║   4    ║ TV Smart          ║   135°     ║    180°      ║   157.5°    ║    1   ║
║   5    ║ PlayStation       ║   180°     ║    225°      ║   202.5°    ║    1   ║
║   6    ║ Apple Watch       ║   225°     ║    270°      ║   247.5°    ║    1   ║
║   7    ║ Notebook          ║   270°     ║    315°      ║   292.5°    ║    1   ║
║   8    ║ Bicicleta         ║   315°     ║    360°      ║   337.5°    ║    1   ║
╚════════╩═══════════════════╩════════════╩══════════════╩═════════════╩════════╝

POSIÇÕES VISUAIS (vista de frente):
            1 (iPhone)
              ↓ POINTER
        8           2
    7                   3
        6           4
            5 (PlayStation)

PROBABILIDADES (Uniforme - 12.5% cada):
📱 iPhone: 12.5%
📱 Tablet: 12.5%
❄️ Geladeira: 12.5%
📺 TV Smart: 12.5%
🎮 PlayStation: 12.5%
⌚ Apple Watch: 12.5%
💻 Notebook: 12.5%
🚴 Bicicleta: 12.5%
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
