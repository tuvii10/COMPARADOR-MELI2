/**
 * Tipos que modelan las respuestas de la API de Mercado Libre.
 * Todos los campos marcados con [OFICIAL] provienen directamente de la API.
 * Los marcados con [INFERENCIA] son derivados por esta aplicación.
 */

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface MeliTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number; // segundos
  scope: string;
  user_id: number;
  refresh_token?: string;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface MeliSearchResponse {
  site_id: string;
  paging: {
    total: number;
    primary_results: number;
    offset: number;
    limit: number;
  };
  results: MeliSearchItem[];
  filters: MeliFilter[];
  available_filters: MeliFilter[];
}

/** Item tal como aparece en los resultados de búsqueda */
export interface MeliSearchItem {
  id: string; // [OFICIAL] ej: "MLA1234567890"
  site_id: string; // [OFICIAL] ej: "MLA"
  title: string; // [OFICIAL]
  seller: {
    id: number; // [OFICIAL]
    nickname: string; // [OFICIAL]
    permalink?: string;
    registration_date?: string;
    car_dealer?: boolean;
    real_estate_agency?: boolean;
    tags?: string[];
  };
  price: number; // [OFICIAL] precio actual
  original_price: number | null; // [OFICIAL] precio sin descuento
  currency_id: string; // [OFICIAL] ej: "ARS"
  available_quantity: number; // [OFICIAL]
  buying_mode: string; // [OFICIAL] "buy_it_now" | "auction"
  listing_type_id: string; // [OFICIAL] "gold_pro" | "gold_special" | "gold" | ...
  stop_time: string; // [OFICIAL]
  condition: string; // [OFICIAL] "new" | "used"
  permalink: string; // [OFICIAL] link directo a la publicación
  thumbnail: string; // [OFICIAL]
  thumbnail_id: string;
  accepts_mercadopago: boolean; // [OFICIAL]
  shipping: {
    free_shipping: boolean; // [OFICIAL]
    mode: string;
    tags: string[];
    logistic_type?: string;
    store_pick_up?: boolean;
  };
  address?: {
    state_id?: string;
    state_name?: string;
    city_id?: string;
    city_name?: string;
  };
  attributes?: MeliAttribute[];
  official_store_id: number | null; // [OFICIAL] null si no es tienda oficial
  official_store_name?: string | null;
  domain_id?: string;
  catalog_product_id: string | null; // [OFICIAL] ID del producto en el catálogo
  catalog_listing?: boolean; // [OFICIAL]
  sale_price?: {
    price_id?: string;
    amount?: number;
    conditions?: {
      eligible?: boolean;
      context_restrictions?: string[];
      start_time?: string | null;
      end_time?: string | null;
    };
    currency_id?: string;
    exchange_rate?: number | null;
    payment_method_prices?: unknown[];
    payment_method_type?: string;
    regular_amount?: number | null;
    type?: string;
    metadata?: unknown;
  } | null;
  use_thumbnail_id?: boolean;
  winner_item_id?: string | null;
  differential_pricing?: unknown | null;
  discounts?: unknown | null;
  promotions?: unknown[];
  installments?: {
    quantity?: number;
    amount?: number;
    rate?: number;
    currency_id?: string;
    metadata?: unknown;
  } | null;
  tags?: string[];
  order_backend?: number;
}

// ─── Item Detail ──────────────────────────────────────────────────────────────

/** Item completo desde /items/{id} */
export interface MeliItem extends MeliSearchItem {
  description?: string;
  video_id?: string | null;
  subtitle?: string | null;
  health?: number | null; // Salud de la publicación (0-1), cuando disponible
  sold_quantity?: number;
}

// ─── User / Seller ─────────────────────────────────────────────────────────────

export interface MeliUser {
  id: number; // [OFICIAL]
  nickname: string; // [OFICIAL]
  permalink: string; // [OFICIAL]
  registration_date?: string;
  country_id?: string;
  address?: {
    state?: string;
    city?: string;
  };
  seller_reputation: MeliSellerReputation | null; // [OFICIAL]
  buyer_reputation?: unknown;
  status?: {
    site_status?: string;
  };
  tags?: string[]; // [OFICIAL] ej: ["eshop", "mshops", "user_info_verified"]
  eshop?: {
    nick_name?: string;
    eshop_id?: number;
    site_id?: string;
    eshop_logo_url?: string;
    eshop_status_id?: number;
    site_status?: string;
  } | null;
}

export interface MeliSellerReputation {
  /**
   * [OFICIAL] Nivel de reputación.
   * Valores posibles: "5_green" | "4_light_green" | "3_yellow" | "2_orange" | "1_red" | null
   * null = vendedor nuevo sin transacciones suficientes
   */
  level_id: string | null;

  /**
   * [OFICIAL] Condición de Mercado Líder.
   * Valores: "platinum" | "gold" | "silver" | null
   */
  power_seller_status: "platinum" | "gold" | "silver" | null;

  transactions: {
    period: string; // "historic" | "60 days"
    total: number; // [OFICIAL]
    completed: number; // [OFICIAL]
    canceled: number; // [OFICIAL]
    ratings: {
      negative: number; // [OFICIAL] 0-1 float
      neutral: number; // [OFICIAL] 0-1 float
      positive: number; // [OFICIAL] 0-1 float
    };
  } | null;

  metrics?: {
    sales?: {
      period?: string;
      completed?: number;
    };
    claims?: {
      period?: string;
      rate?: number;
      value?: number;
    };
    delayed_handling_time?: {
      period?: string;
      rate?: number;
      value?: number;
    };
    cancellations?: {
      period?: string;
      rate?: number;
      value?: number;
    };
  } | null;
}

// ─── API Error ────────────────────────────────────────────────────────────────

export interface MeliApiError {
  message: string;
  error: string;
  status: number;
  cause?: unknown[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

// ─── Catalog Product Items ─────────────────────────────────────────────────────

/**
 * Item devuelto por GET /products/{catalog_product_id}/items
 * [ENDPOINT OFICIAL] — Este es el endpoint real que funciona para obtener
 * todos los vendedores compitiendo en un catálogo.
 */
export interface MeliCatalogProductItem {
  item_id: string;           // [OFICIAL]
  site_id: string;           // [OFICIAL]
  seller_id: number;         // [OFICIAL]
  accepts_mercadopago: boolean;
  price: number;             // [OFICIAL]
  original_price: number | null; // [OFICIAL]
  currency_id: string;       // [OFICIAL]
  condition: string;         // [OFICIAL] "new" | "used"
  listing_type_id: string;   // [OFICIAL] "gold_pro" | "gold_special" | ...
  official_store_id: number | null; // [OFICIAL]
  shipping: {
    free_shipping: boolean;  // [OFICIAL]
    store_pick_up: boolean;
    local_pick_up: boolean;
    mode: string;
    logistic_type: string;
    tags: string[];
    cost?: number;
  };
  tags: string[];
  warranty?: string | null;
  deal_ids: string[];
  user_product_id?: string;
  min_purchase_unit?: number;
  seller_address?: {
    city?: { id: string; name: string };
    state?: { id: string; name: string };
    neighborhood?: { id: string; name: string };
  };
}

/** Respuesta de GET /products/{catalog_product_id} */
export interface MeliProductDetails {
  id: string;
  catalog_product_id: string;
  name: string;          // Título del producto en el catálogo [OFICIAL]
  status: string;
  domain_id: string;
  thumbnail: string;     // URL de thumbnail del producto [OFICIAL]
  pictures: Array<{
    id: string;
    url: string;         // URL de imagen grande [OFICIAL]
    max_width?: number;
    max_height?: number;
  }>;
}

export interface MeliCatalogProductItemsResponse {
  paging: {
    total: number;
    offset: number;
    limit: number;
  };
  results: MeliCatalogProductItem[];
}

export interface MeliFilter {
  id: string;
  name: string;
  type?: string;
  values?: Array<{
    id: string;
    name: string;
    results?: number;
    path_from_root?: Array<{ id: string; name: string }>;
  }>;
}

export interface MeliAttribute {
  id: string;
  name: string;
  value_id?: string | null;
  value_name?: string | null;
  attribute_group_id?: string;
  attribute_group_name?: string;
  value_type?: string;
  values?: Array<{
    id?: string | null;
    name?: string | null;
    metadata?: unknown;
    source?: number;
  }>;
  source?: number;
  value_struct?: unknown | null;
}
