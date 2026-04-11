"use client";

import type { ReputationLevel, PowerSellerStatus } from "@/lib/types";

interface ReputationBadgeProps {
  level: ReputationLevel;
  powerSellerStatus: PowerSellerStatus;
  positiveRatings: number;
  /** Solo muestra el dot de color, sin texto ni ML badge */
  compact?: boolean;
}

const LEVEL_CONFIG: Record<
  ReputationLevel,
  { label: string; dot: string; text: string }
> = {
  "5_green":       { label: "Verde",        dot: "bg-green-500",      text: "text-green-700" },
  "4_light_green": { label: "Verde claro",  dot: "bg-green-400",      text: "text-green-600" },
  "3_yellow":      { label: "Amarillo",     dot: "bg-yellow-400",     text: "text-yellow-700" },
  "2_orange":      { label: "Naranja",      dot: "bg-orange-400",     text: "text-orange-700" },
  "1_red":         { label: "Rojo",         dot: "bg-red-500",        text: "text-red-700" },
  new:             { label: "Nuevo",        dot: "bg-gray-300",       text: "text-gray-600" },
  unknown:         { label: "Desconocido",  dot: "bg-gray-200",       text: "text-gray-500" },
};

const POWER_SELLER_CONFIG: Record<
  NonNullable<PowerSellerStatus>,
  { label: string; color: string }
> = {
  platinum: { label: "Platino",  color: "text-blue-700 bg-blue-50"  },
  gold:     { label: "Oro",      color: "text-yellow-700 bg-yellow-50" },
  silver:   { label: "Plata",    color: "text-gray-600 bg-gray-100"  },
};

/**
 * Muestra la reputación del vendedor: termómetro + Mercado Líder + rating %.
 * Todos los datos son OFICIALES de la API de MercadoLibre.
 */
export function ReputationBadge({
  level,
  powerSellerStatus,
  positiveRatings,
  compact = false,
}: ReputationBadgeProps) {
  const cfg = LEVEL_CONFIG[level] ?? LEVEL_CONFIG.unknown;
  const ratingPct = Math.round(positiveRatings * 100);

  if (compact) {
    const title = [
      cfg.label,
      ratingPct > 0 ? `${ratingPct}% positivo` : null,
      powerSellerStatus ? `ML ${POWER_SELLER_CONFIG[powerSellerStatus].label}` : null,
    ].filter(Boolean).join(" · ");

    return (
      <span
        className={`inline-block w-2.5 h-2.5 rounded-full ${cfg.dot}`}
        title={title}
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {/* Nivel de termómetro */}
      <div className="flex items-center gap-1.5">
        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
        <span className={`text-xs font-medium ${cfg.text}`}>{cfg.label}</span>
        {ratingPct > 0 && (
          <span className="text-xs text-gray-400">({ratingPct}% positivo)</span>
        )}
      </div>

    </div>
  );
}
