/**
 * Cache em memória simples para dados frequentemente acessados
 * Melhora performance reduzindo queries ao banco de dados
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class MemoryCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Limpar cache expirado a cada 5 minutos
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  /**
   * Obter valor do cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data as T;
  }

  /**
   * Definir valor no cache
   * @param key Chave do cache
   * @param data Dados a armazenar
   * @param ttlSeconds Tempo de vida em segundos (padrão: 60s)
   */
  set<T>(key: string, data: T, ttlSeconds: number = 60): void {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + (ttlSeconds * 1000),
    });
  }

  /**
   * Invalidar uma chave específica
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Invalidar todas as chaves que começam com um prefixo
   */
  deleteByPrefix(prefix: string): void {
    const keys = Array.from(this.cache.keys());
    for (const key of keys) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Limpar todo o cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Limpar entradas expiradas
   */
  private cleanup(): void {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());
    for (const [key, entry] of entries) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Obter estatísticas do cache
   */
  stats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Instância global do cache
export const cache = new MemoryCache();

// Chaves de cache padronizadas
export const CACHE_KEYS = {
  wheelConfig: 'wheel:config',
  adminStats: 'admin:stats',
  userBalance: (userId: string) => `user:${userId}:balance`,
  userSession: (userId: string) => `user:${userId}:session`,
  affiliateStats: (userId: string) => `affiliate:${userId}:stats`,
  managerStats: (userId: string) => `manager:${userId}:stats`,
};

// TTL padrões em segundos
export const CACHE_TTL = {
  wheelConfig: 300, // 5 minutos
  adminStats: 30, // 30 segundos
  userBalance: 10, // 10 segundos
  userSession: 60, // 1 minuto
  affiliateStats: 30, // 30 segundos
  managerStats: 30, // 30 segundos
};
