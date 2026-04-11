import type { AnalysisResult } from "./types";

export interface InternalCosts {
  sku: string;
  costPrice: number | null;
  mlCommission: number | null;          // % (ej: 13.5 = 13.5%)
  installmentCommission: number | null; // %
  shippingCost: number | null;          // ARS
}

export interface ProductEntry {
  url: string;
  status: "loading" | "done" | "error";
  result: AnalysisResult | null;
  error: string | null;
  internalCosts: InternalCosts | null;
}
