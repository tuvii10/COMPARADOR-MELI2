"use client";

import { useState } from "react";
import type { ProductEntry } from "@/lib/app-types";

interface Props {
  products: ProductEntry[];
  watchedSellers: string[];
  onAdd: (nickname: string) => void;
  onRemove: (nickname: string) => void;
}

export function WatchlistPanel({ products, watchedSellers, onAdd, onRemove }: Props) {
  const [input, setInput] = useState("");

  const handleAdd = () => {
    const nick = input.trim();
    if (!nick) return;
    onAdd(nick);
    setInput("");
  };

  const doneProducts = products.filter((p) => p.status === "done" && p.result !== null);

  return (
    <div className="bg-ui-surface border border-ui-border rounded-xl shadow-card p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-ui-text">Mis vendedores</h3>
        <p className="text-xs text-ui-muted mt-0.5">
          Seguí tu posición en cada catálogo
        </p>
      </div>

      {/* Input */}
      <div className="flex gap-1.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); handleAdd(); }
          }}
          placeholder="Nick del vendedor..."
          className="flex-1 bg-ui-elevated border border-ui-border text-ui-text
                     placeholder:text-ui-faint rounded-lg px-3 py-1.5 text-xs
                     focus:outline-none focus:ring-2 focus:ring-accent-blue/30
                     focus:border-accent-blue transition-all min-w-0"
        />
        <button
          onClick={handleAdd}
          disabled={!input.trim()}
          className="w-7 h-7 rounded-lg bg-accent-blue disabled:bg-ui-elevated
                     flex items-center justify-center flex-shrink-0 transition-colors
                     hover:bg-accent-blue-2 disabled:cursor-not-allowed
                     border border-accent-blue/50 disabled:border-ui-border"
          aria-label="Agregar vendedor"
        >
          <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Lista */}
      {watchedSellers.length === 0 ? (
        <p className="text-xs text-ui-muted text-center py-3 leading-relaxed">
          Agregá tus nicks para ver tu posición en cada catálogo
        </p>
      ) : (
        <div className="space-y-2.5 pt-1">
          {watchedSellers.map((nick) => {
            const stats = getSellerStats(nick, doneProducts);
            return (
              <div key={nick} className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-ui-text truncate">{nick}</p>
                  {doneProducts.length === 0 ? (
                    <p className="text-[11px] text-ui-muted mt-0.5">Sin catálogos cargados</p>
                  ) : stats.winning === 0 && stats.losing === 0 ? (
                    <p className="text-[11px] text-ui-muted mt-0.5">No aparece en ningún catálogo</p>
                  ) : (
                    <div className="flex gap-2 mt-0.5 flex-wrap">
                      {stats.winning > 0 && (
                        <span className="text-[11px] text-emerald-400 font-medium">
                          ● {stats.winning} ganando
                        </span>
                      )}
                      {stats.losing > 0 && (
                        <span className="text-[11px] text-red-400 font-medium">
                          ● {stats.losing} perdiendo
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => onRemove(nick)}
                  className="flex-shrink-0 text-ui-faint hover:text-red-400 transition-colors mt-0.5"
                  aria-label={`Quitar ${nick}`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getSellerStats(nick: string, products: ProductEntry[]): { winning: number; losing: number } {
  let winning = 0;
  let losing = 0;
  for (const p of products) {
    if (!p.result) continue;
    const match = p.result.sellers.find(
      (s) => s.sellerNickname.toLowerCase() === nick.toLowerCase()
    );
    if (!match) continue;
    if (match.itemId === p.result.winner?.itemId) winning++;
    else losing++;
  }
  return { winning, losing };
}
