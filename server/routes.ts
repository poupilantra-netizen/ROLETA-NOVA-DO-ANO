// ============================================
// CORREÇÃO DA FUNÇÃO calcularAnguloRoleta
// ============================================

/**
 * ❌ PROBLEMA IDENTIFICADO:
 *
 * A função atual faz: anguloInvertido = 360 - anguloNoSetor
 *
 * Isso está ERRADO porque:
 * 1. Você está sorteando um ângulo aleatório DENTRO do setor (ex: 10° para "R$ 0,00")
 * 2. Depois inverte: 360 - 10 = 350°
 * 3. A roleta gira 350°, mas deveria girar apenas 10° para alinhar o prêmio com o pointer
 *
 * ✅ SOLUÇÃO:
 *
 * Não precisa inverter! O frontend já está preparado para receber o ângulo direto.
 * Você só precisa enviar o ângulo do setor sorteado.
 */

interface SetorRoleta {
  premio: string;
  valorNumerico: number;
  anguloInicio: number;
  anguloFim: number;
  peso: number;
}

const SETORES_ROLETA_EXTERNA: SetorRoleta[] = [
  {
    premio: "R$ 0,00",
    valorNumerico: 0,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 40,
  },
  {
    premio: "R$ 6,00",
    valorNumerico: 600,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 20,
  },
  {
    premio: "R$ 10,00",
    valorNumerico: 1000,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 15,
  },
  {
    premio: "R$ 20,00",
    valorNumerico: 2000,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 10,
  },
  {
    premio: "R$ 50,00",
    valorNumerico: 5000,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 8,
  },
  {
    premio: "R$ 500,00",
    valorNumerico: 50000,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 4,
  },
  {
    premio: "R$ 1.000,00",
    valorNumerico: 100000,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 2,
  },
  {
    premio: "R$ 0,50",
    valorNumerico: 50,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 1,
  },
];

const SETORES_ROLETA_BIG: SetorRoleta[] = [
  {
    premio: "iPhone",
    valorNumerico: 0,
    anguloInicio: 0,
    anguloFim: 45,
    peso: 1,
  },
  {
    premio: "Tablet",
    valorNumerico: 0,
    anguloInicio: 45,
    anguloFim: 90,
    peso: 2,
  },
  {
    premio: "Geladeira",
    valorNumerico: 0,
    anguloInicio: 90,
    anguloFim: 135,
    peso: 3,
  },
  {
    premio: "TV Smart",
    valorNumerico: 0,
    anguloInicio: 135,
    anguloFim: 180,
    peso: 4,
  },
  {
    premio: "Notebook",
    valorNumerico: 0,
    anguloInicio: 180,
    anguloFim: 225,
    peso: 5,
  },
  {
    premio: "Playstation",
    valorNumerico: 0,
    anguloInicio: 225,
    anguloFim: 270,
    peso: 6,
  },
  {
    premio: "Bicicleta elétrica",
    valorNumerico: 0,
    anguloInicio: 270,
    anguloFim: 315,
    peso: 7,
  },
  {
    premio: "Smartwatch",
    valorNumerico: 0,
    anguloInicio: 315,
    anguloFim: 360,
    peso: 8,
  },
];

interface AnguloResultado {
  anguloNoSetor: number;
  targetAngle: number; // ← Este é o que vai para o frontend
}

/**
 * ✅ FUNÇÃO CORRIGIDA
 *
 * Calcula o ângulo do centro do setor sorteado
 * O frontend vai girar a roleta até este ângulo alinhar com o pointer (topo)
 */
function calcularAnguloRoleta(setorSorteado: SetorRoleta): AnguloResultado {
  // Calcular o ângulo CENTRAL do setor sorteado
  const anguloNoSetor =
    (setorSorteado.anguloInicio + setorSorteado.anguloFim) / 2;

  // IMPORTANTE: Não precisa inverter!
  // O canvas-wheel já está configurado para:
  // - Girar a roleta no sentido horário
  // - Alinhar o ângulo com o pointer no topo

  return {
    anguloNoSetor,
    targetAngle: anguloNoSetor, // ← Enviar direto para o frontend
  };
}

/**
 * Sorteia um prêmio baseado nos pesos configurados
 */
function sortearPremioComPeso(setores: SetorRoleta[]): SetorRoleta {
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
// EXEMPLO DE USO NA ROTA
// ============================================

/*
app.post(api.wheel.spin.path, async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);

  const user = req.user as any;
  const { wheelType, betAmount } = api.wheel.spin.input.parse(req.body);

  // ... validações ...

  // Sorteia o prêmio
  const setores = wheelType === "big" ? SETORES_ROLETA_BIG : SETORES_ROLETA_EXTERNA;
  const setorSorteado = sortearPremioComPeso(setores);

  // ✅ USA A FUNÇÃO CORRIGIDA
  const angulos = calcularAnguloRoleta(setorSorteado);

  const prizeLabel = setorSorteado.premio;
  const payout = setorSorteado.valorNumerico;

  // ... registra no banco ...

  console.log("🎰 Spin result:", {
    wheelType,
    prizeLabel,
    targetAngle: angulos.targetAngle, // ← Ângulo correto
    payout,
  });

  // ✅ RESPOSTA CORRIGIDA
  res.json({
    prizeLabel,
    payout,
    targetAngle: angulos.targetAngle, // ← Apenas este campo é necessário!
    newBalance: saldoAtual,
  });
});
*/

// ============================================
// TESTE DA FUNÇÃO
// ============================================

function testarCalculoAngulos() {
  console.log("\n=== TESTE: Cálculo de Ângulos ===\n");

  SETORES_ROLETA_EXTERNA.forEach((setor) => {
    const resultado = calcularAnguloRoleta(setor);
    console.log(
      `${setor.premio.padEnd(15)} | Início: ${setor.anguloInicio}° | Fim: ${setor.anguloFim}° | Centro: ${resultado.targetAngle}°`,
    );
  });

  console.log("\n=== Valores Esperados ===");
  console.log("R$ 0,00     → 22.5°");
  console.log("R$ 6,00     → 67.5°");
  console.log("R$ 10,00    → 112.5°");
  console.log("R$ 20,00    → 157.5°");
  console.log("R$ 50,00    → 202.5°");
  console.log("R$ 500,00   → 247.5°");
  console.log("R$ 1.000,00 → 292.5°");
  console.log("R$ 0,50     → 337.5°");
}

// Descomentar para testar:
// testarCalculoAngulos();

export {
  SETORES_ROLETA_EXTERNA,
  SETORES_ROLETA_BIG,
  calcularAnguloRoleta,
  sortearPremioComPeso,
  testarCalculoAngulos,
};
