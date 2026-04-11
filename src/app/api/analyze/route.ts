/**
 * POST /api/analyze
 *
 * Orquestador principal.
 *
 * Flujo real (validado contra la API de MeLi):
 * 1. Parsear URL → obtener catalog_product_id o item_id
 * 2. Si es item → GET /items/{id} → extraer catalog_product_id
 * 3. GET /products/{catalog_product_id}/items → lista de items del catálogo
 * 4. GET /items?ids=... → enriquecer con title, thumbnail, permalink (batch)
 * 5. GET /users?ids=... → reputación de vendedores (batch)
 * 6. Calcular scores → ordenar → retornar
 */

import { NextRequest, NextResponse } from "next/server";
import { parseUrl } from "@/lib/parser/url-parser";
import { getCatalogItems, getItemById, getProductDetails } from "@/lib/meli/items";
import { getUsersByIds } from "@/lib/meli/users";
import { scoreSellerGroup } from "@/lib/scorer/score";
import { memoryCache } from "@/lib/cache/memory-cache";
import { MeliRequestError, MeliAuthError } from "@/lib/meli/client";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  SellerEntry,
  ReputationLevel,
  PowerSellerStatus,
  AnalysisResult,
} from "@/lib/types";
import type { MeliCatalogProductItem, MeliProductDetails, MeliUser } from "@/lib/meli/types";

const CACHE_TTL_MS = parseInt(process.env.CACHE_TTL_SECONDS ?? "300", 10) * 1000;

export async function POST(req: NextRequest): Promise<NextResponse<AnalyzeResponse>> {
  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json(
      { success: false, error: "Body inválido. Se esperaba JSON.", code: "PARSE_ERROR" },
      { status: 400 }
    );
  }

  const { url, forceRefresh = false } = body;

  if (!url || typeof url !== "string" || url.trim().length === 0) {
    return NextResponse.json(
      { success: false, error: "El campo 'url' es requerido.", code: "PARSE_ERROR" },
      { status: 400 }
    );
  }

  // ─── 1. Parsear URL ─────────────────────────────────────────────────────────
  const parsed = parseUrl(url.trim());

  if (parsed.type === "unknown") {
    return NextResponse.json(
      {
        success: false,
        error: `No se pudo identificar un ID de Mercado Libre en: "${url}". Pegá la URL completa de un catálogo (/p/MLAxxxxxx) o de una publicación.`,
        code: "PARSE_ERROR",
      },
      { status: 400 }
    );
  }

  const warnings: string[] = [];

  // ─── 2. Resolver catalog_product_id ────────────────────────────────────────
  let catalogProductId: string;

  if (parsed.type === "catalog") {
    catalogProductId = parsed.id;
  } else {
    // Es un item: obtener su catalog_product_id
    try {
      const item = await getItemById(parsed.id);
      if (!item.catalog_product_id) {
        return NextResponse.json(
          {
            success: false,
            error: `El item ${parsed.id} no pertenece a un catálogo de MercadoLibre. Solo se pueden comparar items de catálogo.`,
            code: "NOT_FOUND",
          },
          { status: 404 }
        );
      }
      catalogProductId = item.catalog_product_id;
    } catch (err) {
      return handleApiError(err, parsed.id);
    }
  }

  // ─── 3. Revisar cache ────────────────────────────────────────────────────────
  const cacheKey = `catalog:${catalogProductId}`;
  if (!forceRefresh) {
    const cached = memoryCache.get<AnalysisResult>(cacheKey);
    if (cached) {
      return NextResponse.json({ success: true, data: cached });
    }
  }

  // ─── 4. Obtener items del catálogo ──────────────────────────────────────────
  // Endpoint: GET /products/{catalog_product_id}/items
  let catalogItems: MeliCatalogProductItem[];
  try {
    catalogItems = await getCatalogItems(catalogProductId);
  } catch (err) {
    return handleApiError(err, catalogProductId);
  }

  if (catalogItems.length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: `No se encontraron vendedores activos para el catálogo ${catalogProductId}.`,
        code: "NOT_FOUND",
      },
      { status: 404 }
    );
  }

  // ─── 5. Obtener nombre y thumbnail del catálogo vía /products/{id} ───────────
  let productDetails: MeliProductDetails | null = null;
  try {
    productDetails = await getProductDetails(catalogProductId);
  } catch (err) {
    console.error("[analyze] Error al obtener producto:", err);
    warnings.push("No se pudo obtener el nombre e imagen del catálogo.");
  }

  // ─── 6. Obtener reputación de vendedores ────────────────────────────────────
  const sellerIds = [...new Set(catalogItems.map((ci) => ci.seller_id))];
  let userMap = new Map<number, MeliUser>();
  try {
    userMap = await getUsersByIds(sellerIds);
  } catch (err) {
    console.error("[analyze] Error al obtener vendedores:", err);
    warnings.push("No se pudo obtener la reputación de algunos vendedores. El scoring de reputación puede ser impreciso.");
  }

  // ─── 7. Merge y score ───────────────────────────────────────────────────────
  // Thumbnail compartido del catálogo (todos los items venden el mismo producto)
  const catalogTitle = productDetails?.name ?? `Catálogo ${catalogProductId}`;
  const catalogThumbnail = productDetails?.thumbnail ??
    productDetails?.pictures?.[0]?.url ?? "";

  const sellerInputs = catalogItems.map((ci, index) =>
    buildSellerEntry(ci, index, catalogThumbnail, userMap, catalogProductId)
  );

  const scored = scoreSellerGroup(sellerInputs);

  // ─── 8. Resultado final ─────────────────────────────────────────────────────
  warnings.push(
    "La posición en el catálogo y la determinación del 'ganador' son INFERENCIAS basadas en el orden devuelto por la API. No son datos oficiales de MercadoLibre."
  );

  const result: AnalysisResult = {
    catalogProductId,
    catalogTitle,
    analyzedAt: new Date().toISOString(),
    cachedUntil: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
    sellers: scored,
    totalSellers: scored.length,
    // Ganador = el que MercadoLibre posiciona #1 en el catálogo (catalogPosition 0)
    winner: scored.find((s) => s.catalogPosition === 0) ?? scored[0] ?? null,
    dataQuality: {
      hasReputationData: userMap.size > 0,
      hasShippingData: true,
      allItemsFromCatalog: true,
      positionIsInferred: true,
    },
    warnings,
  };

  memoryCache.set(cacheKey, result, CACHE_TTL_MS);
  return NextResponse.json({ success: true, data: result });
}

// ─── Builder ──────────────────────────────────────────────────────────────────

function buildSellerEntry(
  ci: MeliCatalogProductItem,
  position: number,
  catalogThumbnail: string,
  userMap: Map<number, MeliUser>,
  catalogProductId: string
): Omit<SellerEntry, "score" | "scoreBreakdown"> {
  const user = userMap.get(ci.seller_id);
  const rep = user?.seller_reputation ?? null;
  const transactions = rep?.transactions ?? null;

  const totalTransactions = transactions?.total ?? 0;
  const canceledTransactions = transactions?.canceled ?? 0;
  const cancellationRate =
    totalTransactions > 0 ? canceledTransactions / totalTransactions : 0;

  // Construir permalink si no lo tenemos del item completo
  // Permalink construido según el formato estándar de MeLi Argentina
  const permalink = `https://articulo.mercadolibre.com.ar/${ci.item_id.replace("MLA", "MLA-")}`;

  return {
    itemId: ci.item_id,
    sellerId: ci.seller_id,
    sellerNickname: user?.nickname ?? `Vendedor ${ci.seller_id}`,
    sellerPermalink: user?.permalink ?? `https://www.mercadolibre.com.ar/perfil/${ci.seller_id}`,
    price: ci.price,
    originalPrice: ci.original_price,
    currencyId: ci.currency_id,
    hasDiscount: ci.original_price !== null && ci.original_price > ci.price,
    freeShipping: ci.shipping?.free_shipping ?? false,
    shippingLogisticType: ci.shipping?.logistic_type ?? null,
    listingTypeId: ci.listing_type_id,
    condition: ci.condition,
    permalink,
    // Todos los items del catálogo venden el mismo producto → misma thumbnail
    thumbnail: catalogThumbnail,
    availableQuantity: 0, // no disponible en /products/{id}/items
    isOfficialStore: ci.official_store_id !== null,
    officialStoreId: ci.official_store_id,
    officialStoreName: null,
    catalogProductId: catalogProductId,
    reputationLevel: mapReputationLevel(rep?.level_id ?? null),
    powerSellerStatus: (rep?.power_seller_status ?? null) as PowerSellerStatus,
    positiveRatings: transactions?.ratings?.positive ?? 0,
    totalTransactions,
    canceledTransactions,
    cancellationRate,
    catalogPosition: position,
  };
}

function mapReputationLevel(levelId: string | null): ReputationLevel {
  if (!levelId) return "new";
  const valid: ReputationLevel[] = ["5_green", "4_light_green", "3_yellow", "2_orange", "1_red"];
  return (valid.find((l) => l === levelId) as ReputationLevel) ?? "unknown";
}

function handleApiError(err: unknown, context: string): NextResponse<AnalyzeResponse> {
  if (err instanceof MeliAuthError) {
    return NextResponse.json(
      { success: false, error: err.message, code: "API_ERROR" },
      { status: 401 }
    );
  }

  if (err instanceof MeliRequestError) {
    if (err.statusCode === 404) {
      return NextResponse.json(
        {
          success: false,
          error: `No se encontró el recurso: ${context}. Verificá que el ID sea correcto.`,
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }
    if (err.statusCode === 429) {
      return NextResponse.json(
        {
          success: false,
          error: "Rate limit alcanzado. Esperá unos segundos e intentá de nuevo.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { success: false, error: `Error de MercadoLibre: ${err.message}`, code: "API_ERROR" },
      { status: 502 }
    );
  }

  console.error("[analyze] Error inesperado:", err);
  return NextResponse.json(
    { success: false, error: "Error interno del servidor.", code: "UNKNOWN" },
    { status: 500 }
  );
}
