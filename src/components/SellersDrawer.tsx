"use client";

import { useEffect, useCallback } from "react";
import Image from "next/image";
import type { AnalysisResult } from "@/lib/types";
import { AnalysisTable } from "./AnalysisTable";

interface SellersDrawerProps {
  result: AnalysisResult | null;
  isOpen: boolean;
  isRefreshing: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

/**
 * Panel lateral (drawer) que muestra todos los vendedores de un catálogo.
 * Se abre al hacer click en una ProductCard.
 */
export function SellersDrawer({
  result,
  isOpen,
  isRefreshing,
  onClose,
  onRefresh,
}: SellersDrawerProps) {

  // Cerrar con Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        className="fixed inset-y-0 right-0 z-50 flex flex-col
                   w-full sm:w-[680px] lg:w-[760px]
                   bg-white shadow-2xl
                   transform transition-transform duration-300 ease-out"
        role="dialog"
        aria-modal="true"
        aria-label={result?.catalogTitle ?? "Vendedores"}
      >
        {/* Header del drawer */}
        <div className="flex-shrink-0 border-b border-gray-200 bg-white">
          <div className="flex items-start gap-3 px-5 py-4">

            {/* Thumbnail */}
            {result?.winner?.thumbnail && (
              <div className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden
                              border border-gray-100 bg-gray-50">
                <Image
                  src={result.winner.thumbnail.replace("http://", "https://")}
                  alt=""
                  width={48}
                  height={48}
                  className="object-contain w-full h-full"
                  unoptimized
                />
              </div>
            )}

            {/* Título y ID */}
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-gray-900 leading-snug line-clamp-2">
                {result?.catalogTitle ?? "Analizando..."}
              </h2>
              {result && (
                <p className="text-xs text-gray-400 font-mono mt-0.5">
                  {result.catalogProductId} · {result.totalSellers} vendedores
                </p>
              )}
            </div>

            {/* Botón cerrar */}
            <button
              onClick={onClose}
              className="flex-shrink-0 p-1.5 rounded-lg hover:bg-gray-100
                         transition-colors text-gray-500 hover:text-gray-700"
              aria-label="Cerrar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {result ? (
            <AnalysisTable
              result={result}
              onRefresh={onRefresh}
              isRefreshing={isRefreshing}
            />
          ) : (
            <div className="flex items-center justify-center h-40">
              <div className="flex items-center gap-2 text-gray-400">
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10"
                          stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span className="text-sm">Cargando vendedores...</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
