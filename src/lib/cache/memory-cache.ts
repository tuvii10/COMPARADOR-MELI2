/**
 * Cache en memoria con TTL por entrada.
 * Para MVP: simple Map con timestamps.
 * Para escalar: reemplazar por Redis con la misma interfaz.
 *
 * El TTL default viene de CACHE_TTL_SECONDS (env) o 300 segundos.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number; // timestamp ms
}

const DEFAULT_TTL_MS =
  parseInt(process.env.CACHE_TTL_SECONDS ?? "300", 10) * 1000;

// Store global del proceso (sobrevive entre requests en el mismo proceso Next.js)
const store = new Map<string, CacheEntry<unknown>>();

// Limpieza periódica para evitar memory leaks en procesos de larga duración
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    store.forEach((entry, key) => {
      if (now > entry.expiresAt) store.delete(key);
    });
  }, 60_000); // cada 1 minuto
}

export const memoryCache = {
  /** Guarda un valor con TTL opcional (ms). */
  set<T>(key: string, value: T, ttlMs: number = DEFAULT_TTL_MS): void {
    store.set(key, { data: value, expiresAt: Date.now() + ttlMs });
  },

  /** Retorna el valor si existe y no expiró, o null. */
  get<T>(key: string): T | null {
    const entry = store.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return null;
    }
    return entry.data;
  },

  /** Elimina una entrada del cache. */
  delete(key: string): void {
    store.delete(key);
  },

  /** Invalida todas las entradas que contengan el substring en su key. */
  invalidateByPrefix(prefix: string): void {
    store.forEach((_, key) => {
      if (key.startsWith(prefix)) store.delete(key);
    });
  },

  /** Retorna el timestamp de expiración de una entrada, o null si no existe. */
  getExpiresAt(key: string): number | null {
    const entry = store.get(key);
    return entry ? entry.expiresAt : null;
  },

  /** Tamaño actual del cache (para debugging). */
  size(): number {
    return store.size;
  },
};
