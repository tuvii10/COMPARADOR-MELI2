/**
 * Servicios para obtener items de la API de MercadoLibre.
 *
 * Endpoints usados:
 *   - GET /products/{catalog_id}/items      → items de un catálogo [FUNCIONA CON TOKEN]
 *   - GET /items/{item_id}                  → detalle de item individual
 *   - GET /items?ids={id1},{id2},...        → multiget de items (título, thumbnail, permalink)
 *   - GET /sites/{site_id}/search?q={query} → búsqueda por texto (fallback)
 *
 * NOTA: GET /sites/MLA/search está bloqueado por política de MercadoLibre
 * para apps de terceros. Usamos /products/{id}/items como alternativa oficial.
 */

import { meliGet } from "./client";
import type {
  MeliItem,
  MeliCatalogProductItem,
  MeliCatalogProductItemsResponse,
  MeliProductDetails,
  MeliSearchResponse,
  MeliSearchItem,
} from "./types";

const SITE_ID = process.env.MELI_SITE_ID ?? "MLA";
const SEARCH_LIMIT = Math.min(
  parseInt(process.env.MELI_SEARCH_LIMIT ?? "50", 10),
  50
);

// ─── Catalog items via /products/{id}/items ───────────────────────────────────

/**
 * Trae todos los items que compiten dentro de un mismo catálogo.
 * Endpoint: GET /products/{catalog_product_id}/items
 *
 * La posición en el array es el orden en que MercadoLibre rankea a los vendedores
 * dentro del catálogo. El índice 0 es el mejor posicionado (INFERENCIA posicional).
 */
export async function getCatalogItems(
  catalogProductId: string
): Promise<MeliCatalogProductItem[]> {
  const data = await meliGet<MeliCatalogProductItemsResponse>(
    `/products/${catalogProductId}/items`,
    { limit: SEARCH_LIMIT }
  );
  return data.results;
}

// ─── Detalle de item ──────────────────────────────────────────────────────────

/**
 * Obtiene el detalle completo de un item por su ID.
 * Usado para obtener: title, permalink, thumbnail, catalog_product_id.
 * Endpoint: GET /items/{item_id}
 */
export async function getItemById(itemId: string): Promise<MeliItem> {
  return meliGet<MeliItem>(`/items/${itemId}`);
}

/**
 * Obtiene múltiples items en una sola llamada (batch).
 * Máximo 20 IDs por request.
 * Usado para enriquecer con: title, permalink, thumbnail.
 *
 * Endpoint: GET /items?ids={id1},{id2},...
 */
export async function getItemsByIds(itemIds: string[]): Promise<Map<string, MeliItem>> {
  if (itemIds.length === 0) return new Map();

  const BATCH_SIZE = 20;
  const itemMap = new Map<string, MeliItem>();

  for (let i = 0; i < itemIds.length; i += BATCH_SIZE) {
    const batch = itemIds.slice(i, i + BATCH_SIZE);
    const batchMap = await fetchItemsBatch(batch);
    batchMap.forEach((item, id) => itemMap.set(id, item));
  }

  return itemMap;
}

type MultiGetItemResponse = Array<{ code: number; body: MeliItem }>;

async function fetchItemsBatch(itemIds: string[]): Promise<Map<string, MeliItem>> {
  const data = await meliGet<MultiGetItemResponse>("/items", {
    ids: itemIds.join(","),
  });

  const map = new Map<string, MeliItem>();
  data
    .filter((entry) => entry.code === 200)
    .forEach((entry) => map.set(entry.body.id, entry.body));
  return map;
}

// ─── Detalle del producto de catálogo ────────────────────────────────────────

/**
 * Obtiene el nombre y thumbnail del producto de catálogo.
 * Endpoint: GET /products/{catalog_product_id}
 * Usado para: título de la página + thumbnail compartido del catálogo.
 */
export async function getProductDetails(
  catalogProductId: string
): Promise<MeliProductDetails> {
  return meliGet<MeliProductDetails>(`/products/${catalogProductId}`);
}

// ─── Búsqueda por texto (fallback) ───────────────────────────────────────────

/**
 * Búsqueda de items por texto libre.
 * Fallback para items que no tienen catalog_product_id.
 * Endpoint: GET /sites/MLA/search?q={query}
 */
export async function searchByQuery(
  query: string,
  categoryId?: string
): Promise<MeliSearchItem[]> {
  const params: Record<string, string | number> = {
    q: query,
    limit: SEARCH_LIMIT,
  };
  if (categoryId) params["category"] = categoryId;

  const data = await meliGet<MeliSearchResponse>(`/sites/${SITE_ID}/search`, params);
  return data.results;
}
