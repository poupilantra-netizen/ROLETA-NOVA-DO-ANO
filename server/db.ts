import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Use connection pooler for better handling of database lifecycle
const poolUrl = process.env.DATABASE_URL.replace('.us-east-2', '-pooler.us-east-2');

const isProduction = process.env.NODE_ENV === 'production';

export const pool = new Pool({ 
  connectionString: poolUrl,
  max: isProduction ? 20 : 10,
  min: isProduction ? 5 : 2,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 10000,
  allowExitOnIdle: false,
});

let connectionCount = 0;

pool.on('connect', () => {
  connectionCount++;
  if (connectionCount === 1 || !isProduction) {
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
