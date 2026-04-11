/**
 * Pesos del algoritmo de scoring.
 * Desacoplados en este archivo para facilitar ajuste sin tocar la lógica.
 *
 * Los pesos deben sumar 1.0.
 */

import type { ScoreWeights } from "../types";

export const DEFAULT_WEIGHTS: ScoreWeights = {
  price: 0.35,      // Precio competitivo
  shipping: 0.20,   // Envío gratis
  reputation: 0.25, // Reputación del vendedor
  quality: 0.20,    // Calidad del listing + posición + tienda oficial
};

/**
 * Mapeo de nivel de reputación a score base (0-1).
 * [DATO OFICIAL]: los valores de level_id los define MercadoLibre.
 */
export const REPUTATION_LEVEL_SCORES: Record<string, number> = {
  "5_green": 1.0,
  "4_light_green": 0.80,
  "3_yellow": 0.50,
  "2_orange": 0.25,
  "1_red": 0.05,
  new: 0.40,      // Vendedor nuevo: sin historial pero sin penalidad severa
  unknown: 0.30,  // No se pudo obtener la reputación
};

/**
 * Bonus por condición de Mercado Líder.
 * [DATO OFICIAL]: los valores de power_seller_status los define MercadoLibre.
 */
export const POWER_SELLER_BONUS: Record<string, number> = {
  platinum: 0.15,
  gold: 0.10,
  silver: 0.05,
};

/**
 * Score por tipo de publicación.
 * [DATO OFICIAL]: listing_type_id viene directamente de la API.
 * gold_pro = máxima exposición | gold_special = alta exposición | etc.
 */
export const LISTING_TYPE_SCORES: Record<string, number> = {
  gold_pro: 1.0,
  gold_special: 0.80,
  gold: 0.60,
  silver: 0.40,
  bronze: 0.20,
  free: 0.10,
};

/** Penalidad aplicada cuando la tasa de cancelación supera este umbral */
export const CANCELLATION_RATE_PENALTY_THRESHOLD = 0.10; // 10%
export const CANCELLATION_RATE_PENALTY = 0.15; // resta 15 puntos del score de reputación

/** Bonus por ser tienda oficial */
export const OFFICIAL_STORE_BONUS = 0.30;

/** Peso de la posición en el catálogo dentro del score de calidad (0-1) */
export const POSITION_WEIGHT_IN_QUALITY = 0.40;

/**
 * Cuántas posiciones "degradan" el score posicional.
 * El item en posición 0 tiene score 1.0, el de posición N tiene score ~0.
 */
export const POSITION_DECAY_STEPS = 20;
