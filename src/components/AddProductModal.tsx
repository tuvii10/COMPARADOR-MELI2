"use client";

import { useState, useEffect } from "react";
import type { InternalCosts } from "@/lib/app-types";

interface Props {
  url: string;
  onConfirm: (costs: InternalCosts) => void;
  onCancel: () => void;
}

export function AddProductModal({ url, onConfirm, onCancel }: Props) {
  const [sku, setSku] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [mlCommission, setMlCommission] = useState("");
  const [installmentCommission, setInstallmentCommission] = useState("");
  const [shippingCost, setShippingCost] = useState("");

  // Cerrar con Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onCancel]);

  const handleConfirm = () => {
    onConfirm({
      sku: sku.trim(),
      costPrice: costPrice ? parseFloat(costPrice) : null,
      mlCommission: mlCommission ? parseFloat(mlCommission) : null,
      installmentCommission: installmentCommission ? parseFloat(installmentCommission) : null,
      shippingCost: shippingCost ? parseFloat(shippingCost) : null,
    });
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 pt-5 pb-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 text-base">Agregar producto</h3>
            <p className="text-xs text-gray-400 font-mono mt-1 truncate" title={url}>
              {url}
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Todos los campos son opcionales — sirven para calcular tu rentabilidad.
            </p>
          </div>

          {/* Campos */}
          <div className="px-5 py-4 space-y-3">
            <Field
              label="SKU"
              placeholder="ej. MI-SKU-001"
              value={sku}
              onChange={setSku}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Precio costo"
                placeholder="0.00"
                prefix="$"
                value={costPrice}
                onChange={setCostPrice}
                type="number"
              />
              <Field
                label="Costo envío (ME)"
                placeholder="0.00"
                prefix="$"
                value={shippingCost}
                onChange={setShippingCost}
                type="number"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Comisión ML"
                placeholder="0"
                suffix="%"
                value={mlCommission}
                onChange={setMlCommission}
                type="number"
              />
              <Field
                label="Comisión cuotas"
                placeholder="0"
                suffix="%"
                value={installmentCommission}
                onChange={setInstallmentCommission}
                type="number"
              />
            </div>
          </div>

          {/* Acciones */}
          <div className="px-5 pb-5 flex gap-2 justify-end">
            <button onClick={onCancel} className="btn-secondary">
              Cancelar
            </button>
            <button onClick={handleConfirm} className="btn-primary">
              Agregar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Campo reutilizable ────────────────────────────────────────────────────────

function Field({
  label,
  placeholder,
  value,
  onChange,
  prefix,
  suffix,
  type = "text",
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
  type?: "text" | "number";
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div
        className="flex items-center border border-gray-200 rounded-lg overflow-hidden
                   focus-within:ring-2 focus-within:ring-meli-blue focus-within:border-transparent"
      >
        {prefix && (
          <span className="px-2.5 py-2 text-xs text-gray-400 bg-gray-50 border-r border-gray-200 select-none">
            {prefix}
          </span>
        )}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 text-sm focus:outline-none min-w-0"
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? "any" : undefined}
        />
        {suffix && (
          <span className="px-2.5 py-2 text-xs text-gray-400 bg-gray-50 border-l border-gray-200 select-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}
