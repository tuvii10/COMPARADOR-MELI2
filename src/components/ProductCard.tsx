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
      className="w-full text-left group bg-ui-surface border border-ui-border rounded-xl
                 shadow-card hover:border-accent-blue/40 hover:shadow-glow-blue
                 transition-all duration-200 cursor-pointer focus:outline-none
                 focus:ring-2 focus:ring-accent-blue/40"
    >
      <div className="p-4 flex gap-4 items-start">

        {/* Thumbnail */}
        <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden
                        border border-ui-border bg-ui-elevated
                        flex items-center justify-center">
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
            <span className="text-2xl opacity-20">📦</span>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">

          {/* Meta: ID + SKU */}
          <div className="flex items-center gap-2.5 mb-1 flex-wrap">
            <span className="text-[11px] text-ui-muted font-mono">{result.catalogProductId}</span>
            {internalCosts?.sku && (
              <span className="text-[11px] text-ui-muted font-mono">
                SKU: <span className="text-accent-blue-2 font-semibold">{internalCosts.sku}</span>
              </span>
            )}
          </div>

          {/* Título */}
          <p className="text-sm font-semibold text-ui-text line-clamp-2 leading-snug mb-2.5">
            {result.catalogTitle ?? result.catalogProductId}
          </p>

          {winner ? (
            <div className="space-y-1.5">
              {/* Precio */}
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-xl font-black text-white">
                  {CURRENCY_FMT.format(winner.price)}
                </span>
                {winner.hasDiscount && winner.originalPrice && (
                  <span className="text-xs text-ui-faint line-through">
                    {CURRENCY_FMT.format(winner.originalPrice)}
                  </span>
                )}
                {winner.freeShipping && (
                  <span className="badge bg-emerald-500/10 text-emerald-400
                                   ring-1 ring-emerald-500/30 text-[11px]">
                    Envío gratis
                  </span>
                )}
              </div>

              {/* Vendedor */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <ReputationBadge
                  level={winner.reputationLevel}
                  powerSellerStatus={winner.powerSellerStatus}
                  positiveRatings={winner.positiveRatings}
                  compact
                />
                <span className="text-xs font-medium text-ui-muted">{winner.sellerNickname}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ui-faint">Sin vendedores activos</p>
          )}
        </div>

        {/* Watchlist + flecha */}
        <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
          {watchedMatches.map(({ seller, isWinning, rank }) => (
            <span
              key={seller.sellerNickname}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                          text-[10px] font-semibold ring-1 ${
                isWinning
                  ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30"
                  : "bg-red-500/10 text-red-400 ring-red-500/30"
              }`}
              title={isWinning ? "Es el #1 del catálogo" : `Posición #${rank}`}
            >
              <span className="text-[8px]">●</span>
              {seller.sellerNickname}
              {!isWinning && <span className="opacity-60">#{rank}</span>}
            </span>
          ))}

          <div className="flex items-center gap-1 text-xs text-accent-blue font-medium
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
        <div className="border-t border-ui-border px-4 py-2.5 bg-ui-elevated/50">
          <CostBand costs={internalCosts!} salePrice={winner.price} />
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-ui-border px-4 py-2 bg-ui-elevated/30 rounded-b-xl
                      flex items-center justify-between">
        <span className="text-[11px] text-ui-muted font-mono">
          {new Date(result.analyzedAt).toLocaleTimeString("es-AR", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
        <span className="text-[11px] text-accent-blue font-medium group-hover:text-accent-blue-2 transition-colors">
          Ver todos los vendedores →
        </span>
      </div>
    </button>
  );
}

// ─── Banda de costos ──────────────────────────────────────────────────────────

function CostBand({ costs, salePrice }: { costs: InternalCosts; salePrice: number }) {
  const mlComm    = costs.mlCommission         ? salePrice * costs.mlCommission / 100 : 0;
  const instComm  = costs.installmentCommission ? salePrice * costs.installmentCommission / 100 : 0;
  const shipping  = costs.shippingCost ?? 0;
  const costPrice = costs.costPrice ?? 0;

  const ganancia  = salePrice - costPrice - mlComm - instComm - shipping;
  const margenPct = salePrice > 0 ? (ganancia / salePrice) * 100 : 0;

  const profitClass =
    margenPct >= 20 ? "text-emerald-400 bg-emerald-500/10 ring-emerald-500/30"
    : margenPct >= 10 ? "text-amber-400 bg-amber-500/10 ring-amber-500/30"
    : "text-red-400 bg-red-500/10 ring-red-500/30";

  const Sep = () => <span className="text-ui-faint select-none">−</span>;

  return (
    <div className="flex items-center gap-1.5 text-[11px] flex-wrap font-mono">
      <span className="text-ui-muted">{CURRENCY_FMT.format(salePrice)}</span>

      {costs.costPrice !== null && (
        <>
          <Sep />
          <span className="text-ui-muted">
            Costo <span className="text-ui-text font-semibold">{CURRENCY_FMT.format(costPrice)}</span>
          </span>
        </>
      )}

      {(mlComm + instComm) > 0 && (
        <>
          <Sep />
          <span className="text-ui-muted">
            Comis. <span className="text-ui-text font-semibold">{CURRENCY_FMT.format(mlComm + instComm)}</span>
          </span>
        </>
      )}

      {shipping > 0 && (
        <>
          <Sep />
          <span className="text-ui-muted">
            Envío <span className="text-ui-text font-semibold">{CURRENCY_FMT.format(shipping)}</span>
          </span>
        </>
      )}

      {costs.costPrice !== null && (
        <>
          <span className="text-ui-faint select-none">=</span>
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
    <div className="bg-ui-surface border border-ui-border rounded-xl shadow-card p-4 flex gap-4 animate-pulse">
      <div className="flex-shrink-0 w-20 h-20 rounded-lg bg-ui-elevated" />
      <div className="flex-1 space-y-2.5">
        <div className="h-3 bg-ui-elevated rounded w-1/3" />
        <div className="h-4 bg-ui-elevated rounded w-3/4" />
        <div className="h-3 bg-ui-elevated rounded w-1/2" />
        <div className="h-6 bg-ui-elevated rounded w-1/4 mt-2" />
      </div>
      <p className="sr-only">Analizando {url}...</p>
    </div>
  );
}
