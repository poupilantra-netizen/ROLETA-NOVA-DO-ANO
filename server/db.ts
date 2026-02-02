import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Use DATABASE_URL directly - do not modify the connection string
// Pool otimizado para milhares de usuários simultâneos
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 50, // Aumentado para suportar mais conexões simultâneas
  min: 5, // Manter conexões prontas
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  allowExitOnIdle: false, // Manter pool ativo
});

let connectionLogged = false;

pool.on('connect', () => {
  if (!connectionLogged) {
    connectionLogged = true;
    console.log('✅ Conexão com banco de dados estabelecida');
  }
});

pool.on('error', (err) => {
  console.error('❌ Erro no pool de conexões:', err);
});

export const db = drizzle(pool, { schema });

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Falha ao conectar ao banco:', err);
  } else {
    console.log('✅ Banco de dados conectado:', res.rows[0]);
  }
});
