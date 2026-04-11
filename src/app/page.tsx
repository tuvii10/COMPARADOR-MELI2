"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { normalizeInput } from "@/lib/parser/url-parser";
import { ProductCard } from "@/components/ProductCard";
import { SellersDrawer } from "@/components/SellersDrawer";
import { AddProductModal } from "@/components/AddProductModal";
import { WatchlistPanel } from "@/components/WatchlistPanel";
import type { AnalyzeResponse } from "@/lib/types";
import type { ProductEntry, InternalCosts } from "@/lib/app-types";

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Home() {
  const [products, setProducts]           = useState<ProductEntry[]>([]);
  const [inputValue, setInputValue]       = useState("");
  const [inputError, setInputError]       = useState<string | null>(null);
  const [pendingUrl, setPendingUrl]       = useState<string | null>(null);
  const [watchedSellers, setWatchedSellers] = useState<string[]>([]);
  const [drawerProductId, setDrawerProductId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing]   = useState(false);
  const [isRefreshingAll, setIsRefreshingAll] = useState(false);
  const [dbLoaded, setDbLoaded]           = useState(false);

  const inputRef           = useRef<HTMLInputElement>(null);
  const autoRefreshTimer   = useRef<ReturnType<typeof setInterval> | null>(null);
  const refreshAllFnRef    = useRef<() => void>(() => {});
  const productsRef        = useRef<ProductEntry[]>([]);
  const watchedSellersRef  = useRef<string[]>([]);
  const saveDebounceRef    = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mantener refs sincronizadas con el estado
  useEffect(() => { productsRef.current = products; }, [products]);
  useEffect(() => { watchedSellersRef.current = watchedSellers; }, [watchedSellers]);

  const drawerResult =
    products.find((p) => p.result?.catalogProductId === drawerProductId)?.result ?? null;

  // ─── Persistencia en DB ──────────────────────────────────────────────────────

  /** Guarda el estado actual en la DB con debounce de 500ms */
  const scheduleSave = useCallback(() => {
    if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
    saveDebounceRef.current = setTimeout(() => {
      const saved = productsRef.current.map((p) => ({
        url: p.url,
        internalCosts: p.internalCosts,
      }));
      fetch("/api/user-data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: saved, watchers: watchedSellersRef.current }),
      }).catch(() => {});
    }, 500);
  }, []);

  /** Carga productos y watchers del usuario desde la DB al iniciar */
  const analyzeUrl = useCallback(
    async (url: string, forceRefresh = false, internalCosts: InternalCosts | null = null): Promise<void> => {
      setProducts((prev) => {
        const exists = prev.find((p) => p.url === url);
        if (exists) {
          return prev.map((p) =>
            p.url === url ? { ...p, status: "loading", error: null } : p
          );
        }
        return [...prev, { url, status: "loading", result: null, error: null, internalCosts }];
      });

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, forceRefresh }),
        });
        const data: AnalyzeResponse = await res.json();
        setProducts((prev) =>
          prev.map((p) => {
            if (p.url !== url) return p;
            if (data.success) return { ...p, status: "done", result: data.data, error: null };
            return { ...p, status: "error", result: null, error: data.error };
          })
        );
      } catch {
        setProducts((prev) =>
          prev.map((p) =>
            p.url === url
              ? { ...p, status: "error", result: null, error: "Error de conexión" }
              : p
          )
        );
      }
    },
    []
  );

  // Cargar desde DB al montar
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/user-data");
        if (!res.ok) return;
        const data: {
          products: { url: string; internalCosts: InternalCosts | null }[];
          watchers: string[];
        } = await res.json();

        if (data.watchers?.length > 0) {
          setWatchedSellers(data.watchers);
        }

        if (data.products?.length > 0) {
          // Inicializar como loading
          setProducts(
            data.products.map((p) => ({
              url: p.url,
              status: "loading" as const,
              result: null,
              error: null,
              internalCosts: p.internalCosts,
            }))
          );
          // Analizar cada uno
          for (const p of data.products) {
            analyzeUrl(p.url, false, p.internalCosts);
          }
        }
      } catch {
        // Ignorar — el usuario puede agregar manualmente
      } finally {
        setDbLoaded(true);
      }
    };
    load();
  }, [analyzeUrl]);

  // Guardar en DB cuando cambian products o watchedSellers (después de la carga inicial)
  useEffect(() => {
    if (!dbLoaded) return;
    scheduleSave();
  }, [products, watchedSellers, dbLoaded, scheduleSave]);

  // ─── Auto-refresh ────────────────────────────────────────────────────────────

  const handleRefreshAll = useCallback(async () => {
    const toRefresh = products.filter((p) => p.status === "done" || p.status === "error");
    if (toRefresh.length === 0) return;
    setIsRefreshingAll(true);
    await Promise.all(toRefresh.map((p) => analyzeUrl(p.url, true)));
    setIsRefreshingAll(false);
  }, [products, analyzeUrl]);

  useEffect(() => { refreshAllFnRef.current = handleRefreshAll; }, [handleRefreshAll]);

  useEffect(() => {
    if (autoRefreshTimer.current) clearInterval(autoRefreshTimer.current);
    if (products.length > 0) {
      autoRefreshTimer.current = setInterval(() => refreshAllFnRef.current(), 30_000);
    }
    return () => { if (autoRefreshTimer.current) clearInterval(autoRefreshTimer.current); };
  }, [products.length]);

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleOpenModal = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const urls = normalizeInput(inputValue);
      if (urls.length === 0) {
        setInputError("Ingresá una URL o ID de Mercado Libre válido");
        return;
      }
      const url = urls[0]!;
      if (products.some((p) => p.url === url)) {
        setInputError("Ese producto ya está en la lista");
        return;
      }
      setInputError(null);
      setPendingUrl(url);
      setInputValue("");
    },
    [inputValue, products]
  );

  const handleModalConfirm = useCallback(
    (costs: InternalCosts) => {
      if (!pendingUrl) return;
      analyzeUrl(pendingUrl, false, costs);
      setPendingUrl(null);
    },
    [pendingUrl, analyzeUrl]
  );

  const handleModalCancel = useCallback(() => {
    if (pendingUrl) setInputValue(pendingUrl);
    setPendingUrl(null);
  }, [pendingUrl]);

  const handleRefreshDrawer = useCallback(async () => {
    if (!drawerProductId) return;
    const entry = products.find((p) => p.result?.catalogProductId === drawerProductId);
    if (!entry) return;
    setIsRefreshing(true);
    await analyzeUrl(entry.url, true);
    setIsRefreshing(false);
  }, [drawerProductId, products, analyzeUrl]);

  const handleRemoveProduct = useCallback(
    (url: string) => {
      setProducts((prev) => {
        const entry = prev.find((p) => p.url === url);
        if (entry?.result?.catalogProductId === drawerProductId) setDrawerProductId(null);
        return prev.filter((p) => p.url !== url);
      });
    },
    [drawerProductId]
  );

  const handleAddWatcher = useCallback((nick: string) => {
    setWatchedSellers((prev) =>
      prev.some((s) => s.toLowerCase() === nick.toLowerCase()) ? prev : [...prev, nick]
    );
  }, []);

  const handleRemoveWatcher = useCallback((nick: string) => {
    setWatchedSellers((prev) => prev.filter((s) => s !== nick));
  }, []);

  const openDrawer = useCallback((catalogProductId: string) => {
    setDrawerProductId(catalogProductId);
  }, []);

  const handleClearAll = useCallback(() => {
    setProducts([]);
    setDrawerProductId(null);
    // Guardar lista vacía inmediatamente
    fetch("/api/user-data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ products: [], watchers: watchedSellersRef.current }),
    }).catch(() => {});
  }, []);

  // ─── Render ──────────────────────────────────────────────────────────────────

  const hasProducts = products.length > 0;

  return (
    <div className="space-y-4">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-gray-900">Comparador de Catálogo</h1>
        <p className="mt-1 text-sm text-gray-500">
          Cargá catálogos de Mercado Libre Argentina y compará vendedores al instante.
        </p>
      </div>

      {/* Input */}
      <form onSubmit={handleOpenModal}>
        <div
          className={`flex items-center gap-2 rounded-xl border bg-white px-3 py-2 shadow-sm
                      transition-colors focus-within:ring-2 focus-within:ring-meli-blue focus-within:border-transparent
                      ${inputError ? "border-red-300 bg-red-50" : "border-gray-300"}`}
        >
          <input
            ref={inputRef}
            id="url-input"
            type="text"
            value={inputValue}
            onChange={(e) => { setInputValue(e.target.value); setInputError(null); }}
            placeholder="Pegá una URL o ID de MercadoLibre..."
            className="flex-1 bg-transparent text-sm font-mono focus:outline-none placeholder:text-gray-400 min-w-0"
            spellCheck={false}
            autoComplete="off"
          />
          {inputError && (
            <span className="text-xs text-red-500 whitespace-nowrap">{inputError}</span>
          )}
          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="flex-shrink-0 w-8 h-8 rounded-lg bg-meli-blue disabled:bg-gray-200
                       flex items-center justify-center transition-colors
                       hover:bg-blue-600 disabled:cursor-not-allowed"
            aria-label="Agregar"
          >
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </form>

      {/* Contenido principal con sidebar */}
      <div className="flex gap-5 items-start">

        {/* Columna principal */}
        <div className="flex-1 min-w-0 space-y-3">

          {hasProducts ? (
            <>
              {/* Encabezado */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-sm font-semibold text-gray-700">
                  {products.length} producto{products.length !== 1 ? "s" : ""} en la lista
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRefreshAll}
                    disabled={isRefreshingAll || products.every((p) => p.status === "loading")}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg
                               text-xs font-medium border border-gray-200 bg-white text-gray-600
                               hover:border-meli-blue hover:text-meli-blue transition-colors
                               disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <svg
                      className={`w-3.5 h-3.5 ${isRefreshingAll ? "animate-spin" : ""}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    {isRefreshingAll ? "Actualizando..." : "Refrescar"}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors"
                  >
                    Limpiar lista
                  </button>
                </div>
              </div>

              {/* Tarjetas */}
              <div className="grid grid-cols-1 gap-3">
                {products.map((entry) => (
                  <div key={entry.url} className="relative group/item">
                    {entry.status === "loading" ? (
                      <ProductCard isLoading={true} url={entry.url} />
                    ) : entry.status === "error" ? (
                      <ProductCardError
                        url={entry.url}
                        error={entry.error ?? "Error desconocido"}
                        onRetry={() => analyzeUrl(entry.url, true)}
                        onRemove={() => handleRemoveProduct(entry.url)}
                      />
                    ) : entry.result ? (
                      <ProductCard
                        result={entry.result}
                        internalCosts={entry.internalCosts}
                        watchedSellers={watchedSellers}
                        onClick={() => openDrawer(entry.result!.catalogProductId)}
                      />
                    ) : null}

                    {entry.status !== "loading" && (
                      <button
                        onClick={() => handleRemoveProduct(entry.url)}
                        className="absolute top-2 right-2 opacity-0 group-hover/item:opacity-100
                                   p-1 rounded-md bg-white border border-gray-200
                                   text-gray-400 hover:text-red-500 hover:border-red-200
                                   transition-all text-xs"
                        title="Eliminar de la lista"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

                <button
                  onClick={() => {
                    setInputValue("");
                    setInputError(null);
                    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                    inputRef.current?.focus();
                  }}
                  className="w-full py-3 rounded-xl border-2 border-dashed border-gray-200
                             text-sm font-medium text-gray-400
                             hover:border-meli-blue hover:text-meli-blue hover:bg-meli-blue/5
                             transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Agregar otro producto
                </button>
              </div>
            </>
          ) : (
            <EmptyState loading={!dbLoaded} />
          )}
        </div>

        {/* Sidebar */}
        <div className="w-52 flex-shrink-0 sticky top-4">
          <WatchlistPanel
            products={products}
            watchedSellers={watchedSellers}
            onAdd={handleAddWatcher}
            onRemove={handleRemoveWatcher}
          />
        </div>
      </div>

      {pendingUrl !== null && (
        <AddProductModal
          url={pendingUrl}
          onConfirm={handleModalConfirm}
          onCancel={handleModalCancel}
        />
      )}

      <SellersDrawer
        result={drawerResult}
        isOpen={drawerProductId !== null}
        isRefreshing={isRefreshing}
        onClose={() => setDrawerProductId(null)}
        onRefresh={handleRefreshDrawer}
      />
    </div>
  );
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function ProductCardError({ url, error, onRetry, onRemove }: {
  url: string; error: string; onRetry: () => void; onRemove: () => void;
}) {
  return (
    <div className="card p-4 border-l-4 border-l-red-300">
      <div className="flex items-start gap-3">
        <span className="text-red-400 text-lg flex-shrink-0">⚠</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-mono text-gray-400 truncate mb-1">{url}</p>
          <p className="text-sm text-red-600">{error}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onRetry} className="btn-secondary text-xs py-1">Reintentar</button>
          <button onClick={onRemove} className="btn-secondary text-xs py-1 text-red-500 hover:border-red-200">Quitar</button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ loading }: { loading?: boolean }) {
  if (loading) {
    return (
      <div className="text-center py-16">
        <div className="animate-spin inline-block w-8 h-8 border-2 border-meli-blue border-t-transparent rounded-full mb-4" />
        <p className="text-sm text-gray-400">Cargando tus productos...</p>
      </div>
    );
  }
  return (
    <div className="text-center py-16">
      <div className="text-5xl mb-4">🛒</div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">Tu lista está vacía</h3>
      <p className="text-sm text-gray-400 max-w-sm mx-auto">
        Pegá una URL de catálogo de Mercado Libre y vas a ver las mejores ofertas de cada vendedor con un solo vistazo.
      </p>
      <p className="text-xs text-gray-300 mt-4">
        Solo MercadoLibre Argentina (MLA) · URLs del tipo{" "}
        <code className="bg-gray-100 px-1 rounded">/p/MLA...</code>
      </p>
    </div>
  );
}
