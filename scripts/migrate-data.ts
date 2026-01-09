import { db } from "../server/db";
import { 
  users, deposits, withdrawals, spins, 
  affiliateCommissions, managerCommissions, 
  wheelConfig, paymentGatewayConfig, skipJumpConfig,
  adminSecurityToken
} from "../shared/schema";
import * as fs from "fs";
import * as path from "path";

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.trim().split("\n");
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(",");
  const rows: Record<string, string>[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    
    for (const char of lines[i]) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current);
    
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h.trim()] = values[idx]?.trim() || "";
    });
    rows.push(row);
  }
  
  return rows;
}

function parseSQLInserts(content: string): Record<string, any>[] {
  const rows: Record<string, any>[] = [];
  const insertRegex = /INSERT INTO public\.users VALUES \(([^;]+)\);/g;
  
  let match;
  while ((match = insertRegex.exec(content)) !== null) {
    const valuesStr = match[1];
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    let depth = 0;
    
    for (let i = 0; i < valuesStr.length; i++) {
      const char = valuesStr[i];
      if (char === "'" && valuesStr[i-1] !== "\\") {
        inQuotes = !inQuotes;
        current += char;
      } else if (char === "(" && !inQuotes) {
        depth++;
        current += char;
      } else if (char === ")" && !inQuotes) {
        depth--;
        current += char;
      } else if (char === "," && !inQuotes && depth === 0) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    if (current.trim()) values.push(current.trim());
    
    const parseValue = (v: string): any => {
      v = v.trim();
      if (v === "NULL" || v === "null") return null;
      if (v === "true") return true;
      if (v === "false") return false;
      if (v.startsWith("'") && v.endsWith("'")) {
        return v.slice(1, -1).replace(/''/g, "'");
      }
      if (!isNaN(Number(v)) && v !== "") return Number(v);
      return v;
    };
    
    rows.push({
      id: parseValue(values[0]),
      username: parseValue(values[1]),
      password: parseValue(values[2]),
      email: parseValue(values[3]),
      phone: parseValue(values[4]),
      role: parseValue(values[5]),
      balance: parseValue(values[6]),
      balanceRollover: parseValue(values[7]),
      balanceBonus: parseValue(values[8]),
      balanceBlocked: parseValue(values[9]),
      balanceAffiliate: parseValue(values[10]),
      balanceDemo: parseValue(values[11]),
      isDemo: parseValue(values[12]),
      demoMultiplier: parseValue(values[13]),
      affiliateCommission: parseValue(values[14]),
      managerCommission: parseValue(values[15]),
      managerId: parseValue(values[16]),
      referralCode: parseValue(values[17]),
      referredBy: parseValue(values[18]),
      isGhostUser: parseValue(values[19]),
      createdAt: parseValue(values[20]),
      skipRatio: parseValue(values[21]),
      skipCounter: parseValue(values[22]),
      twoFactorSecret: parseValue(values[23]),
      twoFactorEnabled: parseValue(values[24]),
      ghostDepositAccount: parseValue(values[25]),
      twoFactorBackupCodes: parseValue(values[26]),
    });
  }
  
  return rows;
}

async function migrate() {
  console.log("🚀 Iniciando migração de dados...\n");
  
  const assetsDir = path.join(process.cwd(), "attached_assets");
  
  // 1. USERS - Parse from SQL dump
  console.log("📦 Importando usuários...");
  try {
    const usersSql = fs.readFileSync(path.join(assetsDir, "users_dump_1767968938659.sql"), "utf-8");
    const usersData = parseSQLInserts(usersSql);
    
    for (const u of usersData) {
      try {
        await db.insert(users).values({
          id: u.id,
          username: u.username || `user_${u.id}`,
          password: u.password || "no_password",
          email: u.email,
          phone: u.phone,
          role: u.role || "user",
          balance: u.balance || 0,
          balanceRollover: u.balanceRollover || 0,
          balanceBonus: u.balanceBonus || 0,
          balanceBlocked: u.balanceBlocked || 0,
          balanceAffiliate: u.balanceAffiliate || 0,
          balanceDemo: u.balanceDemo || 0,
          isDemo: u.isDemo || false,
          demoMultiplier: u.demoMultiplier || 300,
          affiliateCommission: u.affiliateCommission || 0,
          managerCommission: u.managerCommission || 0,
          managerId: u.managerId,
          referralCode: u.referralCode,
          referredBy: u.referredBy,
          isGhostUser: u.isGhostUser || false,
          ghostDepositAccount: u.ghostDepositAccount,
          isAdmin: u.role === "admin",
          skipRatio: u.skipRatio || 0,
          skipCounter: u.skipCounter || 0,
          createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
        }).onConflictDoNothing();
      } catch (e: any) {
        console.log(`  ⚠️ User ${u.id}: ${e.message?.slice(0, 50)}`);
      }
    }
    console.log(`  ✅ ${usersData.length} usuários processados\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar usuários: ${e.message}\n`);
  }
  
  // 2. TRANSACTIONS -> DEPOSITS & WITHDRAWALS
  console.log("📦 Importando transações (separando depósitos e saques)...");
  try {
    const txCsv = fs.readFileSync(path.join(assetsDir, "transactions_data_1767968957014.csv"), "utf-8");
    const txData = parseCSV(txCsv);
    
    let depositCount = 0;
    let withdrawalCount = 0;
    
    for (const tx of txData) {
      try {
        const txType = tx.type?.toLowerCase();
        
        if (txType === "deposit") {
          await db.insert(deposits).values({
            id: parseInt(tx.id),
            userId: parseInt(tx.user_id),
            amount: parseInt(tx.amount),
            status: tx.status || "pending",
            isSkipped: tx.is_skipped === "t" || tx.is_skipped === "true",
            isGhostDeposit: tx.is_ghost_deposit === "t" || tx.is_ghost_deposit === "true",
            bspayTransactionId: tx.bspay_transaction_id || null,
            qrCode: tx.qr_code || null,
            qrCodeText: tx.qr_code_text || null,
            expiresAt: tx.expires_at ? new Date(tx.expires_at) : null,
            paidAt: tx.paid_at ? new Date(tx.paid_at) : null,
            createdAt: tx.created_at ? new Date(tx.created_at) : new Date(),
          }).onConflictDoNothing();
          depositCount++;
        } else if (txType === "withdrawal" || txType === "withdraw" || txType === "affiliate_withdrawal") {
          await db.insert(withdrawals).values({
            id: parseInt(tx.id),
            userId: parseInt(tx.user_id),
            amount: parseInt(tx.amount),
            status: tx.status || "pending",
            pixKey: tx.pix_key || null,
            withdrawalType: txType === "affiliate_withdrawal" ? "affiliate" : "user",
            createdAt: tx.created_at ? new Date(tx.created_at) : new Date(),
          }).onConflictDoNothing();
          withdrawalCount++;
        }
      } catch (e: any) {
        // Skip errors
      }
    }
    console.log(`  ✅ ${depositCount} depósitos importados`);
    console.log(`  ✅ ${withdrawalCount} saques importados\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar transações: ${e.message}\n`);
  }
  
  // 3. SPINS
  console.log("📦 Importando spins...");
  try {
    const spinsCsv = fs.readFileSync(path.join(assetsDir, "spins_data_1767968957014.csv"), "utf-8");
    const spinsData = parseCSV(spinsCsv);
    
    let count = 0;
    for (const s of spinsData) {
      try {
        await db.insert(spins).values({
          id: parseInt(s.id),
          userId: parseInt(s.user_id),
          wheelType: s.wheel_type,
          prizeLabel: s.prize_label,
          payout: parseInt(s.payout) || 0,
          createdAt: s.created_at ? new Date(s.created_at) : new Date(),
        }).onConflictDoNothing();
        count++;
      } catch (e) {}
    }
    console.log(`  ✅ ${count} spins importados\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar spins: ${e.message}\n`);
  }
  
  // 4. AFFILIATE COMMISSIONS
  console.log("📦 Importando comissões de afiliados...");
  try {
    const commCsv = fs.readFileSync(path.join(assetsDir, "affiliate_commissions_data_1767968957012.csv"), "utf-8");
    const commData = parseCSV(commCsv);
    
    let count = 0;
    for (const c of commData) {
      try {
        await db.insert(affiliateCommissions).values({
          id: parseInt(c.id),
          affiliateId: parseInt(c.affiliate_id),
          referredUserId: parseInt(c.referred_user_id),
          depositId: parseInt(c.deposit_id),
          depositAmount: parseInt(c.deposit_amount),
          commissionRate: parseInt(c.commission_rate),
          commissionAmount: parseInt(c.commission_amount),
          createdAt: c.created_at ? new Date(c.created_at) : new Date(),
        }).onConflictDoNothing();
        count++;
      } catch (e) {}
    }
    console.log(`  ✅ ${count} comissões importadas\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar comissões: ${e.message}\n`);
  }
  
  // 5. WHEEL CONFIG
  console.log("📦 Importando configuração da roleta...");
  try {
    const wheelCsv = fs.readFileSync(path.join(assetsDir, "wheel_config_data_1767968957015.csv"), "utf-8");
    const wheelData = parseCSV(wheelCsv);
    
    for (const w of wheelData) {
      try {
        await db.insert(wheelConfig).values({
          id: parseInt(w.id),
          wheelType: w.wheel_type,
          sectorNumber: parseInt(w.sector_number),
          weight: parseInt(w.weight) || 0,
          userType: w.user_type || "normal",
        }).onConflictDoNothing();
      } catch (e) {}
    }
    console.log(`  ✅ ${wheelData.length} configurações importadas\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar configuração da roleta: ${e.message}\n`);
  }
  
  // 6. PAYMENT GATEWAY CONFIG
  console.log("📦 Importando configuração do gateway de pagamento...");
  try {
    const payCsv = fs.readFileSync(path.join(assetsDir, "payment_gateway_config_data_1767968957012.csv"), "utf-8");
    const payData = parseCSV(payCsv);
    
    for (const p of payData) {
      try {
        await db.insert(paymentGatewayConfig).values({
          id: parseInt(p.id),
          provider: p.provider,
          clientId: p.client_id,
          clientSecret: p.client_secret,
          webhookUrl: p.webhook_url || null,
          splitUsername: p.split_username || null,
          splitPercentage: parseInt(p.split_percentage) || 6,
          isActive: p.is_active === "t" || p.is_active === "true",
          updatedBy: p.updated_by ? parseInt(p.updated_by) : null,
          createdAt: p.created_at ? new Date(p.created_at) : new Date(),
          updatedAt: p.updated_at ? new Date(p.updated_at) : new Date(),
        }).onConflictDoNothing();
      } catch (e) {}
    }
    console.log(`  ✅ ${payData.length} configurações importadas\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar configuração do gateway: ${e.message}\n`);
  }
  
  // 7. SKIPJUMP CONFIG
  console.log("📦 Importando configuração SkipJump...");
  try {
    const skipCsv = fs.readFileSync(path.join(assetsDir, "skipjump_config_data_1767968957013.csv"), "utf-8");
    const skipData = parseCSV(skipCsv);
    
    for (const s of skipData) {
      try {
        await db.insert(skipJumpConfig).values({
          id: parseInt(s.id),
          globalCounter: parseInt(s.global_counter) || 0,
          ratio: parseInt(s.ratio) || 25,
          isActive: s.is_active === "t" || s.is_active === "true",
          updatedAt: s.updated_at ? new Date(s.updated_at) : new Date(),
        }).onConflictDoNothing();
      } catch (e) {}
    }
    console.log(`  ✅ ${skipData.length} configurações importadas\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar configuração SkipJump: ${e.message}\n`);
  }
  
  // 8. ADMIN SECURITY TOKEN
  console.log("📦 Importando tokens de segurança admin...");
  try {
    const tokenCsv = fs.readFileSync(path.join(assetsDir, "admin_security_token_data_1767968957011.csv"), "utf-8");
    const tokenData = parseCSV(tokenCsv);
    
    for (const t of tokenData) {
      try {
        await db.insert(adminSecurityToken).values({
          id: parseInt(t.id),
          adminId: parseInt(t.admin_id),
          token: t.token,
          createdAt: t.created_at ? new Date(t.created_at) : new Date(),
        }).onConflictDoNothing();
      } catch (e) {}
    }
    console.log(`  ✅ ${tokenData.length} tokens importados\n`);
  } catch (e: any) {
    console.log(`  ❌ Erro ao importar tokens: ${e.message}\n`);
  }
  
  // Reset sequences
  console.log("🔄 Resetando sequences...");
  try {
    await db.execute(`SELECT setval('users_id_seq', (SELECT COALESCE(MAX(id), 1) FROM users));`);
    await db.execute(`SELECT setval('deposits_id_seq', (SELECT COALESCE(MAX(id), 1) FROM deposits));`);
    await db.execute(`SELECT setval('withdrawals_id_seq', (SELECT COALESCE(MAX(id), 1) FROM withdrawals));`);
    await db.execute(`SELECT setval('spins_id_seq', (SELECT COALESCE(MAX(id), 1) FROM spins));`);
    await db.execute(`SELECT setval('affiliate_commissions_id_seq', (SELECT COALESCE(MAX(id), 1) FROM affiliate_commissions));`);
    await db.execute(`SELECT setval('wheel_config_id_seq', (SELECT COALESCE(MAX(id), 1) FROM wheel_config));`);
    await db.execute(`SELECT setval('payment_gateway_config_id_seq', (SELECT COALESCE(MAX(id), 1) FROM payment_gateway_config));`);
    await db.execute(`SELECT setval('skipjump_config_id_seq', (SELECT COALESCE(MAX(id), 1) FROM skipjump_config));`);
    await db.execute(`SELECT setval('admin_security_token_id_seq', (SELECT COALESCE(MAX(id), 1) FROM admin_security_token));`);
    console.log("  ✅ Sequences resetadas\n");
  } catch (e: any) {
    console.log(`  ⚠️ Erro ao resetar sequences: ${e.message}\n`);
  }
  
  console.log("✨ Migração concluída!");
  process.exit(0);
}

migrate().catch(console.error);
