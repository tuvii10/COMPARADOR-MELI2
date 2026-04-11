"use client";

import Image from "next/image";
import type { AnalysisResult, SellerEntry } from "@/lib/types";
import type { InternalCosts } from "@/lib/app-types";
import { ReputationBadge } from "./ReputationBadge";

interface ProductCardProps {
  result: AnalysisResult;
  isLoading?: false;
  onClick: () => void;
  watchedSellers?: string[];
  internalCosts?: InternalCosts | null;
}

interface ProductCardLoadingProps {
  isLoading: true;
  url: string;
}

type Props = ProductCardProps | ProductCardLoadingProps;

const CURRENCY_FMT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export function ProductCard(props: Props) {
  if (props.isLoading) {
    return <ProductCardSkeleton url={props.url} />;
  }

  const { result, onClick, watchedSellers = [], internalCosts } = props;
  const winner = result.winner;

  // Matched watched sellers con su estado
  // "Ganando" = tu seller es el más barato (result.winner, sorted by price asc)
  // rank = posición en el ranking de precio (1 = más barato)
  const watchedMatches: Array<{ seller: SellerEntry; isWinning: boolean; rank: number }> = watchedSellers
    .map((nick) =>
      result.sellers.find((s) => s.sellerNickname.toLowerCase() === nick.toLowerCase())
    )
    .filter((s): s is SellerEntry => s !== undefined)
    .map((s) => ({
      seller: s,
      isWinning: s.itemId === result.winner?.itemId,
      rank: result.sellers.findIndex((ss) => ss.itemId === s.itemId) + 1,
    }));

  const hasCostData =
    internalCosts !== null &&
    internalCosts !== undefined &&
    (internalCosts.costPrice !== null ||
      internalCosts.mlCommission !== null ||
      internalCosts.installmentCommission !== null ||
      internalCosts.shippingCost !== null);

  return (
    <button
      onClick={onClick}
      className="card w-full text-left group hover:shadow-md hover:border-meli-blue/30
                 transition-all duration-200 cursor-pointer focus:outline-none
                 focus:ring-2 focus:ring-meli-blue focus:ring-offset-2"
    >
      {/* Cuerpo */}
      <div className="p-4 flex gap-4 items-start">

        {/* Thumbnail */}
        <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border
                        border-gray-100 bg-gray-50 flex items-center justify-center">
          {winner?.thumbnail ? (
            <Image
              src={winner.thumbnail.replace("http://", "https://")}
              alt={result.catalogTitle ?? ""}
              width={80}
              height={80}
              className="object-contain w-full h-full"
              unoptimized
            />
          ) : (
            <span className="text-2xl text-gray-300">📦</span>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">

          {/* Meta: ID catálogo + SKU */}
          <div className="flex items-center gap-2.5 mb-1 flex-wrap">
            <span className="text-[11px] text-gray-400 font-mono">{result.catalogProductId}</span>
            {internalCosts?.sku && (
              <span className="text-[11px] text-gray-400 font-mono">
                SKU: <span className="text-gray-600 font-semibold">{internalCosts.sku}</span>
              </span>
            )}
          </div>

          {/* Título */}
          <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug mb-2.5">
            {result.catalogTitle ?? result.catalogProductId}
          </p>

          {winner ? (
            <div className="space-y-1.5">
              {/* Precio */}
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-xl font-black text-gray-900">
                  {CURRENCY_FMT.format(winner.price)}
                </span>
                {winner.hasDiscount && winner.originalPrice && (
                  <span className="text-xs text-gray-400 line-through">
                    {CURRENCY_FMT.format(winner.originalPrice)}
                  </span>
                )}
                {winner.freeShipping && (
                  <span className="badge bg-green-50 text-green-700 ring-1 ring-green-200 text-[11px]">
                    Envío gratis
                  </span>
                )}
              </div>

              {/* Vendedor: dot · nick · Oficial */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <ReputationBadge
                  level={winner.reputationLevel}
                  powerSellerStatus={winner.powerSellerStatus}
                  positiveRatings={winner.positiveRatings}
                  compact
                />
                <span className="text-xs font-medium text-gray-700">{winner.sellerNickname}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400">Sin vendedores activos</p>
          )}
        </div>

        {/* Watchlist */}
        <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
          {watchedMatches.map(({ seller, isWinning, rank }) => (
            <span
              key={seller.sellerNickname}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ${
                isWinning
                  ? "bg-green-100 text-green-700 ring-green-200"
                  : "bg-red-100 text-red-600 ring-red-200"
              }`}
              title={isWinning ? "Es el más barato del catálogo" : `Posición #${rank} por precio`}
            >
              <span className="text-[8px]">●</span>
              {seller.sellerNickname}
              {!isWinning && (
                <span className="opacity-60">#{rank}</span>
              )}
            </span>
          ))}

          <div className="flex items-center gap-1 text-xs text-meli-blue font-medium
                          group-hover:gap-2 transition-all mt-1">
            <span>{result.totalSellers} vendedores</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Banda de costos internos */}
      {hasCostData && winner && (
        <div className="border-t border-gray-100 px-4 py-2.5 bg-gray-50/60">
          <CostBand costs={internalCosts!} salePrice={winner.price} />
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-gray-100 px-4 py-2 bg-gray-50/50 rounded-b-xl
                      flex items-center justify-between">
        <span className="text-[11px] text-gray-400">
          Actualizado{" "}
          {new Date(result.analyzedAt).toLocaleTimeString("es-AR", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
        <span className="text-[11px] text-meli-blue font-medium group-hover:underline">
          Ver todos los vendedores →
        </span>
      </div>
    </button>
  );
}

// ─── Banda de costos ──────────────────────────────────────────────────────────

function CostBand({ costs, salePrice }: { costs: InternalCosts; salePrice: number }) {
  const mlComm   = costs.mlCommission         ? salePrice * costs.mlCommission / 100         : 0;
  const instComm = costs.installmentCommission ? salePrice * costs.installmentCommission / 100 : 0;
  const shipping = costs.shippingCost ?? 0;
  const costPrice = costs.costPrice ?? 0;

  // VALOR PUBLICADO - COSTO PRODUCTO - COMISION MELI - ENVIO = GANANCIA
  const ganancia  = salePrice - costPrice - mlComm - instComm - shipping;
  const margenPct = salePrice > 0 ? (ganancia / salePrice) * 100 : 0;

  const profitClass =
    margenPct >= 20 ? "text-green-600 bg-green-50 ring-green-200"
    : margenPct >= 10 ? "text-yellow-600 bg-yellow-50 ring-yellow-200"
    : "text-red-600 bg-red-50 ring-red-200";

  const Sep = () => <span className="text-gray-300 select-none">−</span>;

  return (
    <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
      {/* Valor publicado */}
      <span className="text-gray-500 font-medium">{CURRENCY_FMT.format(salePrice)}</span>

      {/* Costo producto */}
      {costs.costPrice !== null && (
        <>
          <Sep />
          <span className="text-gray-500">
            Costo <span className="font-medium text-gray-700">{CURRENCY_FMT.format(costPrice)}</span>
          </span>
        </>
      )}

      {/* Comisión ML + cuotas */}
      {(mlComm + instComm) > 0 && (
        <>
          <Sep />
          <span className="text-gray-500">
            Comis. <span className="font-medium text-gray-700">{CURRENCY_FMT.format(mlComm + instComm)}</span>
          </span>
        </>
      )}

      {/* Envío */}
      {shipping > 0 && (
        <>
          <Sep />
          <span className="text-gray-500">
            Envío <span className="font-medium text-gray-700">{CURRENCY_FMT.format(shipping)}</span>
          </span>
        </>
      )}

      {/* Ganancia */}
      {costs.costPrice !== null && (
        <>
          <span className="text-gray-300 select-none">=</span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ring-1 font-bold ${profitClass}`}>
            {ganancia >= 0 ? "+" : ""}{CURRENCY_FMT.format(ganancia)}
            <span className="font-normal opacity-75">({Math.round(margenPct)}%)</span>
          </span>
        </>
      )}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProductCardSkeleton({ url }: { url: string }) {
  return (
    <div className="card p-4 flex gap-4 animate-pulse">
      <div className="flex-shrink-0 w-20 h-20 rounded-lg bg-gray-200" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/3" />
        <div className="h-6 bg-gray-200 rounded w-1/4 mt-3" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
      </div>
      <div className="space-y-2">
        <div className="w-12 h-6 bg-gray-200 rounded-full" />
      </div>
      <p className="sr-only">Analizando {url}...</p>
    </div>
  );
}
