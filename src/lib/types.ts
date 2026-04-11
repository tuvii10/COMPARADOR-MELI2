/**
 * Tipos de la capa de aplicación.
 * Separados de los tipos de la API de MeLi (lib/meli/types.ts).
 */

// ─── Entrada del usuario ──────────────────────────────────────────────────────

export interface AnalyzeRequest {
  url: string;
  forceRefresh?: boolean;
}

// ─── Resultado por vendedor ───────────────────────────────────────────────────

export interface SellerEntry {
  // Identificadores
  itemId: string; // [OFICIAL]
  sellerId: number; // [OFICIAL]
  sellerNickname: string; // [OFICIAL]
  sellerPermalink: string; // [OFICIAL]

  // Precio
  price: number; // [OFICIAL]
  originalPrice: number | null; // [OFICIAL] precio antes de descuento
  currencyId: string; // [OFICIAL] "ARS"
  hasDiscount: boolean; // [CALCULADO] originalPrice !== null && originalPrice > price

  // Envío
  freeShipping: boolean; // [OFICIAL] item.shipping.free_shipping
  shippingLogisticType: string | null; // [OFICIAL] "fulfillment" | "xd_drop_off" | ...

  // Listing
  listingTypeId: string; // [OFICIAL] "gold_pro" | "gold_special" | "gold" | "bronze" | "free"
  condition: string; // [OFICIAL] "new" | "used"
  permalink: string; // [OFICIAL]
  thumbnail: string; // [OFICIAL]
  availableQuantity: number; // [OFICIAL]

  // Tienda oficial
  isOfficialStore: boolean; // [OFICIAL] official_store_id !== null
  officialStoreId: number | null; // [OFICIAL]
  officialStoreName: string | null; // [OFICIAL] cuando disponible

  // Catálogo
  catalogProductId: string | null; // [OFICIAL] el ID del catálogo al que pertenece

  // Reputación del vendedor (de /users/{id})
  reputationLevel: ReputationLevel; // [OFICIAL]
  powerSellerStatus: PowerSellerStatus; // [OFICIAL]
  positiveRatings: number; // [OFICIAL] 0-1
  totalTransactions: number; // [OFICIAL]
  canceledTransactions: number; // [OFICIAL]
  cancellationRate: number; // [CALCULADO] canceled/total

  // Posición
  /**
   * [INFERENCIA] Índice 0-based en el array de resultados del search.
   * Posición 0 = mejor posicionado en MercadoLibre para este catálogo.
   * NO es un campo oficial de la API. Es una heurística posicional.
   */
  catalogPosition: number;

  // Score
  score: number; // [CALCULADO] 0-100
  scoreBreakdown: ScoreBreakdown; // [CALCULADO] detalle por dimensión
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export interface ScoreBreakdown {
  priceScore: number; // 0-1, contribución del precio
  shippingScore: number; // 0-1, contribución del envío
  reputationScore: number; // 0-1, contribución de la reputación
  qualityScore: number; // 0-1, contribución de la calidad del listing
  // Pesos aplicados
  weights: ScoreWeights;
  // Explicación textual de por qué ganó o perdió en cada dimensión
  explanation: string;
}

export interface ScoreWeights {
  price: number; // default 0.35
  shipping: number; // default 0.20
  reputation: number; // default 0.25
  quality: number; // default 0.20
}

// ─── Resultado del análisis completo ─────────────────────────────────────────

export interface AnalysisResult {
  // Contexto
  catalogProductId: string; // El ID del catálogo analizado
  catalogTitle: string | null; // Título del producto (del primer resultado)
  analyzedAt: string; // ISO timestamp
  cachedUntil: string | null; // ISO timestamp de expiración del cache

  // Resultados
  sellers: SellerEntry[]; // Ordenados por score desc
  totalSellers: number;

  /**
   * El vendedor con mayor score.
   * INFERENCIA: calculado por nuestra lógica, no es el "ganador oficial" de MeLi.
   */
  winner: SellerEntry | null;

  // Meta
  dataQuality: DataQuality;
  warnings: string[]; // Avisos sobre datos faltantes o inferencias usadas
}

export interface DataQuality {
  hasReputationData: boolean;
  hasShippingData: boolean;
  allItemsFromCatalog: boolean;
  positionIsInferred: true; // Siempre true: la posición es siempre inferida
}

// ─── Enums / Union types ──────────────────────────────────────────────────────

export type ReputationLevel =
  | "5_green"
  | "4_light_green"
  | "3_yellow"
  | "2_orange"
  | "1_red"
  | "new" // vendedor nuevo sin reputación
  | "unknown";

export type PowerSellerStatus = "platinum" | "gold" | "silver" | null;

// ─── API response ─────────────────────────────────────────────────────────────

export interface AnalyzeApiResponse {
  success: true;
  data: AnalysisResult;
}

export interface AnalyzeApiError {
  success: false;
  error: string;
  code: "NOT_FOUND" | "PARSE_ERROR" | "API_ERROR" | "RATE_LIMITED" | "UNKNOWN";
}

export type AnalyzeResponse = AnalyzeApiResponse | AnalyzeApiError;
