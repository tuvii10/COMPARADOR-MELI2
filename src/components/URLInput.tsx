"use client";

import { useState, useCallback } from "react";

interface URLInputProps {
  onAnalyze: (url: string) => void;
  isLoading: boolean;
}

const PLACEHOLDER = `Pegá la URL del catálogo o publicación:
https://www.mercadolibre.com.ar/.../p/MLA39582654
https://articulo.mercadolibre.com.ar/MLA-1234567890-...
MLA39582654`;

/**
 * Campo de entrada para pegar URLs de MercadoLibre.
 * Soporta una URL por análisis (múltiples en V2).
 */
export function URLInput({ onAnalyze, isLoading }: URLInputProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = value.trim();
      if (!trimmed) {
        setError("Ingresá una URL o ID de Mercado Libre");
        return;
      }
      setError(null);
      onAnalyze(trimmed);
    },
    [value, onAnalyze]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      // Al pegar, dispara el análisis automáticamente después de un tick
      const pasted = e.clipboardData.getData("text").trim();
      if (pasted) {
        setValue(pasted);
        setError(null);
        setTimeout(() => onAnalyze(pasted), 50);
      }
    },
    [onAnalyze]
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="url-input"
          className="block text-sm font-semibold text-gray-700 mb-1.5"
        >
          URL del catálogo o publicación de Mercado Libre
        </label>
        <textarea
          id="url-input"
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(null); }}
          onPaste={handlePaste}
          placeholder={PLACEHOLDER}
          rows={3}
          className={`w-full rounded-lg border px-4 py-3 text-sm font-mono
            focus:outline-none focus:ring-2 focus:ring-meli-blue focus:border-transparent
            resize-none transition-colors
            ${error ? "border-red-300 bg-red-50" : "border-gray-300 bg-white"}`}
          disabled={isLoading}
          spellCheck={false}
          autoComplete="off"
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        <p className="mt-1.5 text-xs text-gray-400">
          Soporta: URLs de catálogo (/p/MLA...), publicaciones individuales, o IDs directos (MLA...)
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isLoading || !value.trim()}
          className="btn-primary"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Analizando...
            </span>
          ) : (
            "Analizar"
          )}
        </button>

        {value.trim() && !isLoading && (
          <button
            type="button"
            onClick={() => { setValue(""); setError(null); }}
            className="btn-secondary"
          >
            Limpiar
          </button>
        )}
      </div>
    </form>
  );
}
