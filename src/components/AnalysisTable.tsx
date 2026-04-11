"use client";

import { useState, useMemo, Fragment, useEffect } from "react";
import type { SellerEntry, AnalysisResult } from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";
import { ReputationBadge } from "./ReputationBadge";

type SortKey =
  | "score"
  | "price"
  | "reputation"
  | "freeShipping"
  | "catalogPosition";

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

const LOGISTIC_LABELS: Record<string, string> = {
  fulfillment:    "MeLi Full",
  cross_docking:  "MercadoEnvíos",
  xd_drop_off:    "MercadoEnvíos",
  drop_off:       "Retiro en sucursal",
  me1:            "Correo Argentino",
  me2:            "MercadoEnvíos",
  custom:         "Envío propio",
  not_specified:  "Sin especificar",
};

const REPUTATION_ORDER: Record<string, number> = {
  "5_green": 5,
  "4_light_green": 4,
  "3_yellow": 3,
  "2_orange": 2,
  "1_red": 1,
  new: 3,
  unknown: 0,
};

/**
 * Tabla comparativa de vendedores dentro de un catálogo.
 * Permite ordenar por cualquier columna y filtrar por nombre de vendedor.
 */
export function AnalysisTable({ result, onRefresh, isRefreshing }: AnalysisTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("catalogPosition");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [filter, setFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);

  // Reset pagination when filter or sort changes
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
      filter
        ? s.sellerNickname.toLowerCase().includes(filter.toLowerCase())
        : true
    );

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "score":
          cmp = a.score - b.score;
          break;
        case "price":
          cmp = a.price - b.price;
          break;
        case "reputation":
          cmp =
            (REPUTATION_ORDER[a.reputationLevel] ?? 0) -
            (REPUTATION_ORDER[b.reputationLevel] ?? 0);
          break;
        case "freeShipping":
          cmp = (a.freeShipping ? 1 : 0) - (b.freeShipping ? 1 : 0);
          break;
        case "catalogPosition":
          cmp = a.catalogPosition - b.catalogPosition;
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [result.sellers, sortKey, sortDir, filter]);

  const updatedAt = new Date(result.analyzedAt).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const cachedUntil = result.cachedUntil
    ? new Date(result.cachedUntil).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
      })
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
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-48 focus:outline-none focus:ring-2 focus:ring-meli-blue"
          />
          <span className="text-sm text-gray-500">
            {Math.min(visibleCount, sorted.length)} de {sorted.length} vendedor{sorted.length !== 1 ? "es" : ""}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-gray-400">
          <span>Actualizado: {updatedAt}</span>
          {cachedUntil && <span>Cache hasta: {cachedUntil}</span>}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="btn-secondary text-xs py-1.5 flex items-center gap-1.5"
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refrescar
              </>
            )}
          </button>
        </div>
      </div>

      {/* Advertencias */}
      {result.warnings.map((w, i) => (
        <div key={i} className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-xs text-amber-800">
          {w}
        </div>
      ))}

      {/* Tabla */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <SortHeader
                  label=""
                  sortKey="catalogPosition"
                  current={sortKey}
                  dir={sortDir}
                  onSort={handleSort}
                  hint="Posición en el catálogo (inferida)"
                />
                <th className="table-th">Vendedor</th>
                <SortHeader
                  label="Precio"
                  sortKey="price"
                  current={sortKey}
                  dir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Envío"
                  sortKey="freeShipping"
                  current={sortKey}
                  dir={sortDir}
                  onSort={handleSort}
                />
                <th className="table-th">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.slice(0, visibleCount).map((seller, idx) => (
                <Fragment key={seller.itemId}>
                  <tr
                    className={`hover:bg-gray-50 cursor-pointer transition-colors ${
                      seller.itemId === result.winner?.itemId
                        ? "bg-green-50/50"
                        : ""
                    }`}
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === seller.itemId ? null : seller.itemId
                      )
                    }
                  >
                    {/* Posición catálogo */}
                    <td className="table-td text-center w-10">
                      <span className="text-sm font-mono text-gray-500" title="Posición inferida del orden de resultados de la API">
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
                            <span className="font-medium text-gray-900 text-sm truncate max-w-[160px]">
                              {seller.sellerNickname}
                            </span>
                            {seller.condition === "used" && (
                              <span className="badge bg-gray-100 text-gray-500 text-[10px]">
                                Usado
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Precio */}
                    <td className="table-td font-semibold whitespace-nowrap">
                      {CURRENCY_FMT.format(seller.price)}
                      {seller.hasDiscount && (
                        <span className="block text-xs text-gray-400 line-through font-normal">
                          {CURRENCY_FMT.format(seller.originalPrice!)}
                        </span>
                      )}
                    </td>

                    {/* Envío */}
                    <td className="table-td">
                      <div className="space-y-1">
                        {seller.freeShipping ? (
                          <span className="badge bg-green-50 text-green-700 ring-1 ring-green-200">
                            Gratis
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">Con costo</span>
                        )}
                        {seller.shippingLogisticType && (
                          <p className="text-[10px] text-gray-400 whitespace-nowrap">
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
                        className="text-meli-blue hover:underline text-xs font-medium whitespace-nowrap"
                      >
                        Ver
                      </a>
                    </td>
                  </tr>

                  {/* Fila expandida: breakdown del score */}
                  {expandedId === seller.itemId && (
                    <tr className="bg-gray-50/80">
                      <td colSpan={8} className="px-4 py-4">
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
          <div className="py-12 text-center text-gray-400 text-sm">
            No hay vendedores que coincidan con el filtro.
          </div>
        )}
      </div>

      {/* Botón "Cargar más" */}
      {visibleCount < sorted.length && (
        <button
          onClick={() => setVisibleCount((n) => n + 10)}
          className="w-full py-2.5 rounded-xl border border-gray-200 bg-white
                     text-sm font-medium text-gray-600 hover:bg-gray-50
                     hover:border-meli-blue hover:text-meli-blue
                     transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
          Cargar más
          <span className="text-xs text-gray-400 font-normal">
            ({sorted.length - visibleCount} restante{sorted.length - visibleCount !== 1 ? "s" : ""})
          </span>
        </button>
      )}

      <p className="text-xs text-gray-400">
        * Posición de catálogo: INFERENCIA basada en el orden de resultados de la API. Hacé click en una fila para ver el desglose del score.
      </p>
    </div>
  );
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function SortHeader({
  label,
  sortKey,
  current,
  dir,
  onSort,
  hint,
}: {
  label: string;
  sortKey: SortKey;
  current: SortKey;
  dir: SortDir;
  onSort: (k: SortKey) => void;
  hint?: string;
}) {
  const isActive = current === sortKey;
  return (
    <th className="table-th" onClick={() => onSort(sortKey)} title={hint}>
      <span className="flex items-center gap-1">
        {label}
        <span className={`text-[10px] ${isActive ? "text-meli-blue" : "text-gray-300"}`}>
          {isActive ? (dir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

function ScoreBreakdownPanel({ seller }: { seller: SellerEntry }) {
  const bd = seller.scoreBreakdown;
  const w = bd.weights;

  const rows = [
    {
      label: "Precio",
      score: bd.priceScore,
      weight: w.price,
      hint: `${CURRENCY_FMT.format(seller.price)} · Dato oficial`,
      isInferred: false,
    },
    {
      label: "Envío gratis",
      score: bd.shippingScore,
      weight: w.shipping,
      hint: seller.freeShipping ? "Tiene envío gratis · Dato oficial" : "Sin envío gratis · Dato oficial",
      isInferred: false,
    },
    {
      label: "Reputación",
      score: bd.reputationScore,
      weight: w.reputation,
      hint: `Nivel ${seller.reputationLevel} · ${Math.round(seller.positiveRatings * 100)}% positivo · Dato oficial`,
      isInferred: false,
    },
    {
      label: "Calidad listing",
      score: bd.qualityScore,
      weight: w.quality,
      hint: `Tipo: ${seller.listingTypeId} · Posición: #${seller.catalogPosition + 1} (INFERENCIA) · ${seller.isOfficialStore ? "Tienda oficial" : "Sin tienda oficial"}`,
      isInferred: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
          Desglose del score
        </p>
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs text-gray-600 flex items-center gap-1">
                  {row.label}
                  <span className="text-gray-300 text-[10px]">
                    ({Math.round(row.weight * 100)}%)
                  </span>
                  {row.isInferred && (
                    <span className="text-amber-500 text-[10px]">[inf.]</span>
                  )}
                </span>
                <span className="text-xs font-mono text-gray-700">
                  {Math.round(row.score * 100)}
                </span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-meli-blue rounded-full transition-all"
                  style={{ width: `${row.score * 100}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-0.5">{row.hint}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
          Explicación
        </p>
        <p className="text-xs text-gray-600 leading-relaxed">{bd.explanation}</p>
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-[11px] text-gray-400">
            Transacciones: {seller.totalTransactions.toLocaleString("es-AR")} total ·{" "}
            {Math.round(seller.cancellationRate * 100)}% cancelaciones
          </p>
        </div>
      </div>
    </div>
  );
}
