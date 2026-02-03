import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Pool otimizado para Neon com reconexão automática
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 20, // Neon tem limite - manter baixo
  min: 2, // Conexões mínimas
  idleTimeoutMillis: 10000, // Fechar conexões ociosas rápido
  connectionTimeoutMillis: 5000, // Timeout curto para falhar rápido
  ssl: { rejectUnauthorized: false },
  allowExitOnIdle: false,
});

let connectionLogged = false;
let reconnecting = false;

pool.on('connect', () => {
  if (!connectionLogged) {
    connectionLogged = true;
    console.log('✅ Conexão com banco de dados estabelecida');
  }
});

pool.on('error', async (err) => {
  console.error('❌ Erro no pool de conexões:', err.message);
  
  // Reconexão automática em caso de erro
  if (!reconnecting) {
    reconnecting = true;
    console.log('🔄 Tentando reconectar ao banco...');
    
    try {
      // Tenta uma nova conexão
      const client = await pool.connect();
      client.release();
      console.log('✅ Reconexão bem sucedida!');
    } catch (reconnectErr) {
      console.error('❌ Falha na reconexão:', reconnectErr);
    }
    
    reconnecting = false;
  }
});

export const db = drizzle(pool, { schema });

// Função para query com retry automático
export async function queryWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Se for erro de conexão, aguarda e tenta novamente
      if (error.message?.includes('terminating connection') || 
          error.message?.includes('Connection terminated') ||
          error.code === 'ECONNRESET') {
        console.log(`🔄 Retry ${i + 1}/${maxRetries} após erro de conexão...`);
        await new Promise(resolve => setTimeout(resolve, 500 * (i + 1)));
        continue;
      }
      
      // Outros erros, lança imediatamente
      throw error;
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
