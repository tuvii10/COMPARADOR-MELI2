/**
 * Algoritmo de scoring para comparar vendedores dentro de un catálogo.
 *
 * Dimensiones y fuentes de datos:
 * ┌─────────────────────┬──────┬──────────────────────────────────────────┐
 * │ Dimensión           │ Peso │ Fuente                                   │
 * ├─────────────────────┼──────┼──────────────────────────────────────────┤
 * │ Precio              │ 35%  │ item.price                [OFICIAL]      │
 * │ Envío gratis        │ 20%  │ item.shipping.free_shipping [OFICIAL]    │
 * │ Reputación          │ 25%  │ /users/{id} seller_reputation [OFICIAL]  │
 * │ Calidad del listing │ 20%  │ Compuesto:                               │
 * │   ├─ Tienda oficial │      │   item.official_store_id  [OFICIAL]      │
 * │   ├─ Tipo listing   │      │   item.listing_type_id    [OFICIAL]      │
 * │   └─ Posición       │      │   índice en search array  [INFERENCIA]   │
 * └─────────────────────┴──────┴──────────────────────────────────────────┘
 */

import type { SellerEntry, ScoreBreakdown, ScoreWeights } from "../types";
import {
  DEFAULT_WEIGHTS,
  REPUTATION_LEVEL_SCORES,
  POWER_SELLER_BONUS,
  LISTING_TYPE_SCORES,
  CANCELLATION_RATE_PENALTY_THRESHOLD,
  CANCELLATION_RATE_PENALTY,
  OFFICIAL_STORE_BONUS,
  POSITION_WEIGHT_IN_QUALITY,
  POSITION_DECAY_STEPS,
} from "./weights";

/**
 * Calcula el score para todos los sellers de un catálogo.
 * Requiere el grupo completo para normalizar el precio.
 *
 * @returns Array ordenado por score descendente (índice 0 = ganador según nuestra lógica)
 */
export function scoreSellerGroup(
  sellers: Omit<SellerEntry, "score" | "scoreBreakdown">[],
  weights: ScoreWeights = DEFAULT_WEIGHTS
): SellerEntry[] {
  if (sellers.length === 0) return [];

  const minPrice = Math.min(...sellers.map((s) => s.price));

  const scored = sellers.map((seller) => {
    const breakdown = calculateBreakdown(seller, minPrice, weights);
    const score = computeFinalScore(breakdown, weights);

    return {
      ...seller,
      score: Math.round(score * 100) / 100, // 2 decimales
      scoreBreakdown: breakdown,
    };
  });

  // Ordenar por precio ascendente — el más barato es el ganador
  return scored.sort((a, b) => a.price - b.price);
}

// ─── Cálculos por dimensión ───────────────────────────────────────────────────

function calculateBreakdown(
  seller: Omit<SellerEntry, "score" | "scoreBreakdown">,
  minPrice: number,
  weights: ScoreWeights
): ScoreBreakdown {
  const priceScore = calculatePriceScore(seller.price, minPrice);
  const shippingScore = seller.freeShipping ? 1.0 : 0.0;
  const reputationScore = calculateReputationScore(seller);
  const qualityScore = calculateQualityScore(seller);

  const explanation = buildExplanation(seller, {
    priceScore,
    shippingScore,
    reputationScore,
    qualityScore,
    minPrice,
  });

  return {
    priceScore,
    shippingScore,
    reputationScore,
    qualityScore,
    weights,
    explanation,
  };
}

/**
 * Score de precio: normalizado contra el precio mínimo del grupo.
 * Resultado: 1.0 si es el más barato, <1.0 si es más caro.
 * Fórmula: minPrice / price (garantizado 0-1 porque price >= minPrice)
 */
function calculatePriceScore(price: number, minPrice: number): number {
  if (price <= 0 || minPrice <= 0) return 0;
  return Math.min(1.0, minPrice / price);
}

/**
 * Score de reputación: combina level_id + power_seller_status + positive_ratings.
 * Penaliza si la tasa de cancelación es alta.
 */
function calculateReputationScore(
  seller: Omit<SellerEntry, "score" | "scoreBreakdown">
): number {
  // Base desde el nivel de termómetro
  const levelBase = REPUTATION_LEVEL_SCORES[seller.reputationLevel] ?? 0.30;

  // Bonus Mercado Líder
  const psBonus =
    seller.powerSellerStatus !== null
      ? (POWER_SELLER_BONUS[seller.powerSellerStatus] ?? 0)
      : 0;

  // Ponderación con ratings positivos (0-1)
  // 50% peso en level, 35% en ratings, 15% en power seller
  const rawScore =
    levelBase * 0.50 + seller.positiveRatings * 0.35 + psBonus;

  // Penalidad por alta tasa de cancelación
  const penalty =
    seller.cancellationRate > CANCELLATION_RATE_PENALTY_THRESHOLD
      ? CANCELLATION_RATE_PENALTY
      : 0;

  return Math.max(0, Math.min(1.0, rawScore - penalty));
}

/**
 * Score de calidad del listing: combina tienda oficial + tipo de publicación + posición.
 * La posición es INFERENCIA (índice en search results, marcado en la UI).
 */
function calculateQualityScore(
  seller: Omit<SellerEntry, "score" | "scoreBreakdown">
): number {
  let score = 0;

  // Tienda oficial [OFICIAL]
  if (seller.isOfficialStore) score += OFFICIAL_STORE_BONUS;

  // Tipo de publicación [OFICIAL] — usa el resto del presupuesto de score
  const listingTypeScore =
    LISTING_TYPE_SCORES[seller.listingTypeId] ?? 0.30;
  score += listingTypeScore * (1 - POSITION_WEIGHT_IN_QUALITY) * (1 - (seller.isOfficialStore ? OFFICIAL_STORE_BONUS : 0));

  // Posición en catálogo [INFERENCIA]
  // Decay lineal: posición 0 → 1.0, posición DECAY_STEPS → 0.0
  const positionScore = Math.max(
    0,
    1 - seller.catalogPosition / POSITION_DECAY_STEPS
  );
  score += positionScore * POSITION_WEIGHT_IN_QUALITY;

  return Math.min(1.0, score);
}

function computeFinalScore(
  breakdown: ScoreBreakdown,
  weights: ScoreWeights
): number {
  return (
    breakdown.priceScore * weights.price +
    breakdown.shippingScore * weights.shipping +
    breakdown.reputationScore * weights.reputation +
    breakdown.qualityScore * weights.quality
  );
}

// ─── Explicación legible ──────────────────────────────────────────────────────

function buildExplanation(
  seller: Omit<SellerEntry, "score" | "scoreBreakdown">,
  scores: {
    priceScore: number;
    shippingScore: number;
    reputationScore: number;
    qualityScore: number;
    minPrice: number;
  }
): string {
  const parts: string[] = [];

  // Precio
  if (scores.priceScore >= 0.99) {
    parts.push("precio más competitivo del catálogo");
  } else {
    const diff = ((seller.price / scores.minPrice - 1) * 100).toFixed(1);
    parts.push(`precio ${diff}% sobre el más barato`);
  }

  // Envío
  if (seller.freeShipping) {
    parts.push("envío gratis");
  } else {
    parts.push("sin envío gratis");
  }

  // Reputación
  const repLabel: Record<string, string> = {
    "5_green": "reputación verde (máxima)",
    "4_light_green": "reputación verde claro",
    "3_yellow": "reputación amarilla",
    "2_orange": "reputación naranja",
    "1_red": "reputación roja",
    new: "vendedor nuevo",
    unknown: "reputación desconocida",
  };
  const repText = repLabel[seller.reputationLevel] ?? "reputación desconocida";
  if (seller.powerSellerStatus) {
    parts.push(`${repText}, Mercado Líder ${seller.powerSellerStatus}`);
  } else {
    parts.push(repText);
  }

  // Tienda oficial
  if (seller.isOfficialStore) {
    parts.push("tienda oficial");
  }

  // Posición (marcada como inferencia)
  if (seller.catalogPosition === 0) {
    parts.push("posición #1 en el catálogo [inferida]");
  } else {
    parts.push(`posición #${seller.catalogPosition + 1} en el catálogo [inferida]`);
  }

  return parts.join(" · ");
}
