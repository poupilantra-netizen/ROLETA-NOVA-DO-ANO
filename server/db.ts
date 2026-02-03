import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Pool para lançamento
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 10,  // Conservador para Neon
  min: 2,   // 2 conexões prontas
  idleTimeoutMillis: 60000, // 60s (maior que keep-alive de 30s)
  connectionTimeoutMillis: 15000, // 15s (cold start do Neon pode demorar)
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  allowExitOnIdle: false,
});

let connectionLogged = false;

pool.on('connect', () => {
  if (!connectionLogged) {
    connectionLogged = true;
    console.log('✅ Conexão com banco de dados estabelecida');
  }
});

pool.on('error', (err) => {
  console.error('❌ Erro no pool de conexões:', err.message);
});

export const db = drizzle(pool, { schema });

export async function safeQuery<T>(queryFn: () => Promise<T>): Promise<T> {
  try {
    return await queryFn();
  } catch (err: any) {
    if (err.code === '57P01' || err.message?.includes('Connection terminated')) {
      console.log('🔄 Conexão expirou, tentando novamente...');
      await new Promise(r => setTimeout(r, 100));
      return await queryFn();
    }
    throw err;
  }
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 500
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err: any) {
      lastError = err;
      
      const isRetryable = 
        err.code === '57P01' || err.code === '57P03' || 
        err.code === '08006' || err.code === '08003' ||
        err.code === 'ECONNRESET' || err.code === 'ETIMEDOUT' ||
        err.message?.includes('Connection terminated');
      
      if (!isRetryable || attempt === maxRetries) throw err;
      
      console.log(`🔄 Retry ${attempt}/${maxRetries} após erro de conexão...`);
      await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
    }
  }
  throw lastError;
}

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Falha ao conectar ao banco:', err);
  } else {
    console.log('✅ Banco de dados conectado:', res.rows[0]);
  }
});

// Keep-alive: ping a cada 30 segundos para manter Neon acordado
const KEEP_ALIVE_INTERVAL = 30000; // 30 segundos
setInterval(async () => {
  try {
    await pool.query('SELECT 1');
  } catch (err: any) {
    // Silencioso - o pool vai reconectar automaticamente
    if (err.code !== '57P01') {
      console.log('🔄 Keep-alive: reconectando...');
    }
  }
}, KEEP_ALIVE_INTERVAL);
