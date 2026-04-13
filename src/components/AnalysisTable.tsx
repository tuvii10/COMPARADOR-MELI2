"use client";

import { useState, useMemo, Fragment, useEffect } from "react";
import type { SellerEntry, AnalysisResult } from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";
import { ReputationBadge } from "./ReputationBadge";

type SortKey = "score" | "price" | "reputation" | "freeShipping" | "catalogPosition";
type SortDir = "asc" | "desc";

interface AnalysisTableProps {
  result: AnalysisResult;
  onRefresh: () => void;
  isRefreshing: boolean;
}

const CURRENCY_FMT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const LISTING_TYPE_INFO: Record<string, { label: string; cuotas: string; className: string }> = {
  gold_pro:     { label: "Premium",  cuotas: "hasta 12 cuotas", className: "bg-yellow-50 text-yellow-700 ring-yellow-200" },
  gold_special: { label: "Clásica",  cuotas: "hasta 6 cuotas",  className: "bg-blue-50 text-blue-700 ring-blue-200" },
  gold:         { label: "Gold",     cuotas: "con cuotas",       className: "bg-gray-50 text-gray-600 ring-gray-200" },
  bronze:       { label: "Bronze",   cuotas: "sin cuotas",       className: "bg-orange-50 text-orange-600 ring-orange-200" },
  free:         { label: "Gratis",   cuotas: "sin cuotas",       className: "bg-gray-50 text-gray-500 ring-gray-200" },
};

const LOGISTIC_LABELS: Record<string, string> = {
  fulfillment:   "MeLi Full",
  cross_docking: "MercadoEnvíos",
  xd_drop_off:   "MercadoEnvíos",
  drop_off:      "Retiro en sucursal",
  me1:           "Correo Argentino",
  me2:           "MercadoEnvíos",
  custom:        "Envío propio",
  not_specified: "Sin especificar",
};

const REPUTATION_ORDER: Record<string, number> = {
  "5_green": 5, "4_light_green": 4, "3_yellow": 3,
  "2_orange": 2, "1_red": 1, new: 3, unknown: 0,
};

export function AnalysisTable({ result, onRefresh, isRefreshing }: AnalysisTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("catalogPosition");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [filter, setFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);

  useEffect(() => { setVisibleCount(10); }, [filter, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "price" || key === "catalogPosition" ? "asc" : "desc");
    }
  };

  const sorted = useMemo(() => {
    const filtered = result.sellers.filter((s) =>
      filter ? s.sellerNickname.toLowerCase().includes(filter.toLowerCase()) : true
    );
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "score":         cmp = a.score - b.score; break;
        case "price":         cmp = a.price - b.price; break;
        case "reputation":    cmp = (REPUTATION_ORDER[a.reputationLevel] ?? 0) - (REPUTATION_ORDER[b.reputationLevel] ?? 0); break;
        case "freeShipping":  cmp = (a.freeShipping ? 1 : 0) - (b.freeShipping ? 1 : 0); break;
        case "catalogPosition": cmp = a.catalogPosition - b.catalogPosition; break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [result.sellers, sortKey, sortDir, filter]);

  const updatedAt = new Date(result.analyzedAt).toLocaleTimeString("es-AR", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  });
  const cachedUntil = result.cachedUntil
    ? new Date(result.cachedUntil).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false })
    : null;

  return (
    <div className="space-y-3">

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar por vendedor..."
            className="bg-ui-elevated border border-ui-border text-ui-text
                       placeholder:text-ui-faint rounded-lg px-3 py-1.5 text-sm w-48
                       focus:outline-none focus:ring-2 focus:ring-accent-blue/30
                       focus:border-accent-blue transition-all"
          />
          <span className="text-sm text-ui-muted">
            {Math.min(visibleCount, sorted.length)} de {sorted.length} vendedor{sorted.length !== 1 ? "es" : ""}
          </span>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                     bg-accent-blue/10 border border-accent-blue/30 text-accent-blue-2
                     hover:bg-accent-blue/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isRefreshing ? (
            <>
              <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Actualizando...
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refrescar
            </>
          )}
        </button>
      </div>

      {/* Meta: actualizado / cache */}
      <div className="flex items-center gap-3 text-[10px] text-ui-faint font-mono -mt-1">
        <span>Actualizado: {updatedAt}</span>
        {cachedUntil && <span>Cache: {cachedUntil}</span>}
      </div>

      {/* Warnings */}
      {result.warnings.map((w, i) => (
        <div key={i} className="bg-amber-50 border border-amber-200 rounded-lg
                                px-4 py-2.5 text-xs text-amber-700">
          {w}
        </div>
      ))}

      {/* Tabla */}
      <div className="bg-ui-surface border border-ui-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ui-elevated border-b border-ui-border">
              <tr>
                <SortHeader label="" sortKey="catalogPosition" current={sortKey} dir={sortDir}
                  onSort={handleSort} hint="Posición en el catálogo (inferida)" />
                <th className="table-th">Vendedor</th>
                <SortHeader label="Precio" sortKey="price" current={sortKey} dir={sortDir} onSort={handleSort} />
                <SortHeader label="Envío" sortKey="freeShipping" current={sortKey} dir={sortDir} onSort={handleSort} />
                <th className="table-th">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ui-border">
              {sorted.slice(0, visibleCount).map((seller) => (
                <Fragment key={seller.itemId}>
                  <tr
                    className={`cursor-pointer transition-colors ${
                      seller.itemId === result.winner?.itemId
                        ? "bg-emerald-50 hover:bg-emerald-100/60"
                        : "hover:bg-ui-elevated"
                    }`}
                    onClick={() => setExpandedId((prev) => prev === seller.itemId ? null : seller.itemId)}
                  >
                    {/* Posición */}
                    <td className="table-td text-center w-10">
                      <span className={`text-sm font-mono font-bold ${
                        seller.itemId === result.winner?.itemId
                          ? "text-emerald-600"
                          : "text-ui-muted"
                      }`}>
                        {seller.catalogPosition + 1}
                      </span>
                    </td>

                    {/* Vendedor */}
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <ReputationBadge
                          level={seller.reputationLevel}
                          powerSellerStatus={seller.powerSellerStatus}
                          positiveRatings={seller.positiveRatings}
                          compact
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-ui-text text-sm truncate max-w-[160px]">
                              {seller.sellerNickname}
                            </span>
                            {seller.condition === "used" && (
                              <span className="badge bg-ui-elevated text-ui-muted border border-ui-border text-[10px]">
                                Usado
                              </span>
                            )}
                          </div>
                          {(() => {
                            const info = LISTING_TYPE_INFO[seller.listingTypeId];
                            if (!info) return null;
                            return (
                              <span className={`inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium ring-1 ${info.className}`}
                                title={info.cuotas}>
                                {info.label} · {info.cuotas}
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    </td>

                    {/* Precio */}
                    <td className="table-td font-semibold whitespace-nowrap text-ui-text">
                      {CURRENCY_FMT.format(seller.price)}
                      {seller.hasDiscount && (
                        <span className="block text-xs text-ui-faint line-through font-normal">
                          {CURRENCY_FMT.format(seller.originalPrice!)}
                        </span>
                      )}
                    </td>

                    {/* Envío */}
                    <td className="table-td">
                      <div className="space-y-1">
                        {seller.freeShipping ? (
                          <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                            Gratis
                          </span>
                        ) : (
                          <span className="text-ui-muted text-xs">Con costo</span>
                        )}
                        {seller.shippingLogisticType && (
                          <p className="text-[10px] text-ui-faint whitespace-nowrap">
                            {LOGISTIC_LABELS[seller.shippingLogisticType] ?? seller.shippingLogisticType}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Acción */}
                    <td className="table-td" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={seller.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent-blue hover:text-accent-blue-2 text-xs font-medium
                                   hover:underline transition-colors whitespace-nowrap"
                      >
                        Ver →
                      </a>
                    </td>
                  </tr>

                  {/* Fila expandida */}
                  {expandedId === seller.itemId && (
                    <tr className="bg-ui-elevated/50">
                      <td colSpan={8} className="px-5 py-4 border-t border-ui-border">
                        <ScoreBreakdownPanel seller={seller} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {sorted.length === 0 && (
          <div className="py-12 text-center text-ui-muted text-sm">
            No hay vendedores que coincidan con el filtro.
          </div>
        )}
      </div>

      {/* Cargar más */}
      {visibleCount < sorted.length && (
        <button
          onClick={() => setVisibleCount((n) => n + 10)}
          className="w-full py-2.5 rounded-xl border border-ui-border bg-ui-elevated
                     text-sm font-medium text-ui-muted hover:border-accent-blue/40
                     hover:text-accent-blue transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
          Cargar más
          <span className="text-xs text-ui-faint font-normal">
            ({sorted.length - visibleCount} restante{sorted.length - visibleCount !== 1 ? "s" : ""})
          </span>
        </button>
      )}

      <p className="text-xs text-ui-faint">
        * Posición de catálogo: INFERENCIA basada en el orden de resultados de la API.
        Hacé click en una fila para ver el desglose del score.
      </p>
    </div>
  );
}

// ─── SortHeader ───────────────────────────────────────────────────────────────

function SortHeader({ label, sortKey, current, dir, onSort, hint }: {
  label: string; sortKey: SortKey; current: SortKey;
  dir: SortDir; onSort: (k: SortKey) => void; hint?: string;
}) {
  const isActive = current === sortKey;
  return (
    <th className="table-th" onClick={() => onSort(sortKey)} title={hint}>
      <span className="flex items-center gap-1">
        {label}
        <span className={`text-[10px] ${isActive ? "text-accent-blue" : "text-ui-faint"}`}>
          {isActive ? (dir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

// ─── ScoreBreakdown ───────────────────────────────────────────────────────────

function ScoreBreakdownPanel({ seller }: { seller: SellerEntry }) {
  const bd = seller.scoreBreakdown;
  const w = bd.weights;

  const rows = [
    { label: "Precio", score: bd.priceScore, weight: w.price,
      hint: `${CURRENCY_FMT.format(seller.price)} · Dato oficial`, isInferred: false },
    { label: "Envío gratis", score: bd.shippingScore, weight: w.shipping,
      hint: seller.freeShipping ? "Tiene envío gratis" : "Sin envío gratis", isInferred: false },
    { label: "Reputación", score: bd.reputationScore, weight: w.reputation,
      hint: `Nivel ${seller.reputationLevel} · ${Math.round(seller.positiveRatings * 100)}% positivo`, isInferred: false },
    { label: "Calidad listing", score: bd.qualityScore, weight: w.quality,
      hint: `Tipo: ${seller.listingTypeId} · Posición #${seller.catalogPosition + 1} (INFERENCIA)`, isInferred: true },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div>
        <p className="text-[11px] font-semibold text-ui-muted uppercase tracking-wider mb-3">
          Desglose del score
        </p>
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-ui-text flex items-center gap-1.5">
                  {row.label}
                  <span className="text-ui-faint text-[10px]">({Math.round(row.weight * 100)}%)</span>
                  {row.isInferred && (
                    <span className="text-amber-500/80 text-[10px]">[inf.]</span>
                  )}
                </span>
                <span className="text-xs font-mono text-accent-blue-2">
                  {Math.round(row.score * 100)}
                </span>
              </div>
              <div className="h-1.5 bg-ui-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-blue rounded-full transition-all"
                  style={{ width: `${row.score * 100}%` }}
                />
              </div>
              <p className="text-[10px] text-ui-muted mt-0.5">{row.hint}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[11px] font-semibold text-ui-muted uppercase tracking-wider mb-3">
          Explicación
        </p>
        <p className="text-xs text-ui-text leading-relaxed">{bd.explanation}</p>
        <div className="mt-3 pt-3 border-t border-ui-border">
          <p className="text-[11px] text-ui-muted font-mono">
            Transacciones: {seller.totalTransactions.toLocaleString("es-AR")} ·{" "}
            {Math.round(seller.cancellationRate * 100)}% cancelaciones
          </p>
        </div>
      </div>
    </div>
  );
}
