/**
 * Cliente HTTP para la API de Mercado Libre.
 *
 * Características:
 * - Adjunta el Authorization header si hay token disponible
 * - Maneja rate limit (429) con retry exponencial
 * - Tipea errores de la API correctamente
 * - Loguea errores con contexto suficiente para debugging
 */

import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
} from "axios";
import { getAccessToken, forceTokenRefresh } from "./auth";
import type { MeliApiError } from "./types";

const MELI_API_BASE = "https://api.mercadolibre.com";

/** Pausa la ejecución por `ms` milisegundos */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Crea una instancia de Axios configurada para la API de MeLi */
function createAxiosInstance(): AxiosInstance {
  return axios.create({
    baseURL: MELI_API_BASE,
    timeout: 15_000,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });
}

const httpClient = createAxiosInstance();

/**
 * Realiza un GET a la API de MeLi.
 * - Adjunta el token si existe.
 * - Reintenta hasta 3 veces con backoff exponencial en caso de rate limit (429).
 */
export async function meliGet<T>(
  path: string,
  params?: Record<string, string | number | boolean>,
  retries = 3,
  _authRetried = false
): Promise<T> {
  const token = await getAccessToken();

  const config: AxiosRequestConfig = {
    params,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response: AxiosResponse<T> = await httpClient.get<T>(path, config);
      return response.data;
    } catch (err) {
      const axiosErr = err as AxiosError<MeliApiError>;
      const status = axiosErr.response?.status;

      // Rate limit: esperar y reintentar
      if (status === 429 && attempt < retries) {
        const waitMs = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
        console.warn(
          `[meli/client] Rate limit alcanzado en ${path}. Reintento ${attempt}/${retries} en ${waitMs}ms`
        );
        await sleep(waitMs);
        continue;
      }

      // Token expirado (401): renovar y reintentar una vez
      if (status === 401) {
        if (!_authRetried) {
          console.warn("[meli/client] Token expirado — renovando automáticamente...");
          try {
            await forceTokenRefresh();
            return meliGet<T>(path, params, retries, true);
          } catch {
            throw new MeliAuthError("Token expirado y no se pudo renovar automáticamente.");
          }
        }
        throw new MeliAuthError("Token inválido o expirado");
      }

      if (status === 403) {
        // La API de MeLi requiere access token incluso para endpoints públicos.
        // Sin MELI_ACCESS_TOKEN configurado en .env.local, todos los requests fallan con 403.
        throw new MeliAuthError(
          "La API de MercadoLibre requiere autenticación. " +
          "Configurá MELI_ACCESS_TOKEN en el archivo .env.local. " +
          "Obtené el token en: https://developers.mercadolibre.com.ar/"
        );
      }

      // Error conocido de la API
      if (axiosErr.response?.data) {
        const apiErr = axiosErr.response.data;
        throw new MeliRequestError(
          apiErr.message ?? "Error en la API de MercadoLibre",
          status ?? 0,
          apiErr.error ?? "unknown"
        );
      }

      // Error de red u otro
      throw new MeliRequestError(
        axiosErr.message ?? "Error de red al conectar con MercadoLibre",
        status ?? 0,
        "network_error"
      );
    }
  }

  // Nunca llega acá (el loop siempre termina con return o throw), pero TypeScript lo pide
  throw new MeliRequestError("Máximo de reintentos alcanzado", 429, "rate_limited");
}

// ─── Errores tipados ──────────────────────────────────────────────────────────

export class MeliRequestError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode: string
  ) {
    super(message);
    this.name = "MeliRequestError";
  }
}

export class MeliAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MeliAuthError";
  }
}
