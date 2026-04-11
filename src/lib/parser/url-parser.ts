/**
 * Parser de URLs de Mercado Libre Argentina (MLA).
 *
 * Patrones soportados:
 *
 * 1. Página de catálogo (catalog product):
 *    https://www.mercadolibre.com.ar/...-nombre/p/MLA12345678
 *    https://www.mercadolibre.com.ar/p/MLA12345678
 *    → tipo: "catalog", id: "MLA12345678"
 *
 * 2. Publicación individual (item listing):
 *    https://articulo.mercadolibre.com.ar/MLA-1234567890-titulo-_JM
 *    https://www.mercadolibre.com.ar/nombre-producto_JM#MLA1234567890
 *    → tipo: "item", id: "MLA1234567890"
 *
 * 3. ID directo (sin URL completa):
 *    MLA12345678     → tipo: "catalog"
 *    MLA1234567890   → tipo: "item"
 *
 * Distinción catalog vs item:
 *   - catalog_product_id: 8-9 dígitos  (ej: MLA12345678)
 *   - item_id:            10+ dígitos   (ej: MLA1234567890)
 *   - si el path contiene "/p/" → es catalog
 *   - si viene de articulo.mercadolibre → es item
 */

export type ParsedUrl =
  | { type: "catalog"; id: string }
  | { type: "item"; id: string }
  | { type: "unknown"; raw: string };

/**
 * Parsea una URL o ID de Mercado Libre y retorna su tipo e identificador.
 * Nunca lanza excepciones: retorna { type: "unknown" } si no puede parsear.
 */
export function parseUrl(input: string): ParsedUrl {
  const trimmed = input.trim();

  // ─── Caso 1: ID directo (no es URL) ─────────────────────────────────────
  const bareIdMatch = trimmed.match(/^(MLA[\d]+)$/i);
  if (bareIdMatch) {
    const id = bareIdMatch[1]!.toUpperCase();
    return classifyById(id);
  }

  // ─── Intentamos parsear como URL ─────────────────────────────────────────
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    // No es URL válida, intentar extraer un ID de texto libre
    const idInText = extractMeliId(trimmed);
    if (idInText) return classifyById(idInText);
    return { type: "unknown", raw: trimmed };
  }

  // Solo procesamos dominios de MercadoLibre Argentina
  if (!isMeliDomain(url.hostname)) {
    return { type: "unknown", raw: trimmed };
  }

  // ─── Caso 2: URL de catálogo (/p/MLAxxxxxxxx) ────────────────────────────
  // Ej: /samsung-galaxy-s24-256gb/p/MLA39582654
  const catalogMatch = url.pathname.match(/\/p\/(MLA[\d]+)/i);
  if (catalogMatch) {
    return { type: "catalog", id: catalogMatch[1]!.toUpperCase() };
  }

  // ─── Caso 3: catalog_product_id en query params ──────────────────────────
  // Ej: ?catalog_product_id=MLA39582654
  const catalogParam = url.searchParams.get("catalog_product_id");
  if (catalogParam) {
    const id = catalogParam.toUpperCase();
    if (/^MLA[\d]+$/.test(id)) return { type: "catalog", id };
  }

  // ─── Caso 4: Subdominio articulo.mercadolibre.com.ar ────────────────────
  // Ej: https://articulo.mercadolibre.com.ar/MLA-1234567890-titulo-_JM
  if (url.hostname.startsWith("articulo.")) {
    const itemMatch = url.pathname.match(/\/(MLA)-?(\d+)/i);
    if (itemMatch) {
      return { type: "item", id: `MLA${itemMatch[2]}` };
    }
  }

  // ─── Caso 5: Fragment con ID (#MLAxxxxxxxx) ──────────────────────────────
  // Ej: /nombre_JM#MLA1234567890
  const fragment = url.hash.replace("#", "");
  const fragmentMatch = fragment.match(/^(MLA[\d]+)$/i);
  if (fragmentMatch) {
    return classifyById(fragmentMatch[1]!.toUpperCase());
  }

  // ─── Caso 6: ID en el pathname ───────────────────────────────────────────
  // Ej: /MLA-1234567890-titulo-_JM  o  /nombre_JM
  const pathIdMatch = url.pathname.match(/\/(MLA)-?(\d+)/i);
  if (pathIdMatch) {
    return { type: "item", id: `MLA${pathIdMatch[2]}` };
  }

  // ─── Fallback: buscar cualquier patrón MLA+digits en la URL completa ─────
  const idInUrl = extractMeliId(trimmed);
  if (idInUrl) return classifyById(idInUrl);

  return { type: "unknown", raw: trimmed };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Clasifica un ID de MercadoLibre como catalog o item
 * basándose en la longitud del número.
 *
 * Heurística (verificada empíricamente):
 *   - catalog_product_id: generalmente 8-9 dígitos → MLA12345678
 *   - item_id: generalmente 10+ dígitos → MLA1234567890
 *
 * Si el ID tiene <= 9 dígitos → catalog; si tiene >= 10 → item.
 * Esta es una INFERENCIA en ausencia de path indicador (/p/).
 */
function classifyById(id: string): ParsedUrl {
  const digits = id.replace(/^MLA/i, "");
  // Los catalog_product_id de MeLi típicamente tienen ≤9 dígitos
  if (digits.length <= 9) {
    return { type: "catalog", id: id.toUpperCase() };
  }
  return { type: "item", id: id.toUpperCase() };
}

/** Extrae el primer ID de MeLi (MLA + dígitos) de un string. */
function extractMeliId(text: string): string | null {
  const match = text.match(/\b(MLA[\d]+)\b/i);
  return match ? match[1]!.toUpperCase() : null;
}

/** Verifica que el hostname pertenezca a MercadoLibre Argentina. */
function isMeliDomain(hostname: string): boolean {
  return (
    hostname.endsWith("mercadolibre.com.ar") ||
    hostname.endsWith("mercadolibre.com") ||
    hostname.endsWith("meli.com.ar")
  );
}

/**
 * Normaliza un input del usuario a un string limpio.
 * Soporta pegar múltiples URLs separadas por saltos de línea.
 */
export function normalizeInput(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
