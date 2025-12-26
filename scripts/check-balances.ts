
import { db } from "../server/db";
import { users } from "@shared/schema";

async function checkBalances() {
  const allUsers = await db.select().from(users);
  
  console.log("=== SALDOS DOS USUÁRIOS ===\n");
  
  for (const user of allUsers) {
    console.log(`ID: ${user.id} | Username: ${user.username}`);
    console.log(`  - Balance: R$ ${(user.balance / 100).toFixed(2)}`);
    console.log(`  - Balance Demo: R$ ${(user.balanceDemo / 100).toFixed(2)}`);
    console.log(`  - Is Demo: ${user.isDemo}`);
    console.log(`  - Role: ${user.role}`);
    console.log("---");
  }
  
  process.exit(0);
}

checkBalances().catch(console.error);
