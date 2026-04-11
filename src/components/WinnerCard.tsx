"use client";

import Image from "next/image";
import type { SellerEntry } from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";
import { ReputationBadge } from "./ReputationBadge";

interface WinnerCardProps {
  winner: SellerEntry;
  catalogTitle: string | null;
}

/**
 * Tarjeta destacada del vendedor mejor posicionado según nuestro score.
 *
 * IMPORTANTE: el "ganador" es una INFERENCIA calculada por la app,
 * no un dato oficial de MercadoLibre. Se indica explícitamente en la UI.
 */
export function WinnerCard({ winner, catalogTitle }: WinnerCardProps) {
  const formattedPrice = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(winner.price);

  return (
    <div className="card border-l-4 border-l-green-500 p-5 mb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-green-700 uppercase tracking-wider bg-green-50 px-2 py-0.5 rounded">
              Mejor posicionado
            </span>
            <span className="text-xs text-gray-400 italic">
              (score calculado por la app — inferencia)
            </span>
          </div>
          {catalogTitle && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{catalogTitle}</p>
          )}
        </div>
        <ScoreBadge score={winner.score} size="lg" />
      </div>

      {/* Contenido */}
      <div className="flex gap-4 items-start">
        {/* Thumbnail */}
        {winner.thumbnail && (
          <div className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
            <Image
              src={winner.thumbnail.replace("http://", "https://")}
              alt={winner.sellerNickname}
              width={64}
              height={64}
              className="w-full h-full object-contain"
              unoptimized
            />
          </div>
        )}

        {/* Datos */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <a
              href={winner.sellerPermalink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-base font-bold text-meli-blue hover:underline"
            >
              {winner.sellerNickname}
            </a>
            {winner.isOfficialStore && (
              <span className="badge bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                Tienda Oficial
              </span>
            )}
          </div>

          {/* Precio + envío */}
          <div className="mt-2 flex items-baseline gap-3 flex-wrap">
            <span className="text-2xl font-black text-gray-900">{formattedPrice}</span>
            {winner.originalPrice && (
              <span className="text-sm text-gray-400 line-through">
                {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(winner.originalPrice)}
              </span>
            )}
            {winner.freeShipping && (
              <span className="badge bg-green-50 text-green-700 ring-1 ring-green-200">
                Envío gratis
              </span>
            )}
          </div>

          {/* Reputación */}
          <div className="mt-3">
            <ReputationBadge
              level={winner.reputationLevel}
              powerSellerStatus={winner.powerSellerStatus}
              positiveRatings={winner.positiveRatings}
            />
          </div>

          {/* Explicación del score */}
          <p className="mt-3 text-xs text-gray-500 italic">
            {winner.scoreBreakdown.explanation}
          </p>
        </div>

        {/* CTA */}
        <a
          href={winner.permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary text-sm whitespace-nowrap hidden sm:block"
        >
          Ver publicación
        </a>
      </div>
    </div>
  );
}
