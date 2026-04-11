/**
 * Manejo de autenticación OAuth 2.0 con Mercado Libre.
 *
 * MercadoLibre soporta únicamente:
 *   - grant_type=authorization_code  (flujo web)
 *   - grant_type=refresh_token       (renovación)
 * NO soporta client_credentials.
 *
 * Estrategia del MVP:
 *   1. Si MELI_ACCESS_TOKEN está en env → se usa directamente (modo operador)
 *   2. Si no → la app usa la API pública sin token (rate limit menor, ~100 req/min)
 *   3. El flujo OAuth completo está implementado para cuando el operador quiera
 *      generar/renovar su token via /api/auth/login
 */

import axios from "axios";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import type { MeliTokenResponse } from "./types";

const MELI_AUTH_URL = "https://auth.mercadolibre.com.ar/authorization";
const MELI_TOKEN_URL = "https://api.mercadolibre.com/oauth/token";

// ─── Token en memoria del proceso del servidor ────────────────────────────────
// En producción esto debe persistirse en Redis o DB.
let cachedToken: {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number; // timestamp ms
} | null = null;

function loadTokenFromEnv(): void {
  const envToken = process.env.MELI_ACCESS_TOKEN;
  const envRefresh = process.env.MELI_REFRESH_TOKEN;
  if (envToken && !cachedToken) {
    cachedToken = {
      accessToken: envToken,
      refreshToken: envRefresh ?? null,
      // Asumimos 6 horas de vida si viene del env (tokens de MeLi duran 6h)
      expiresAt: Date.now() + 6 * 60 * 60 * 1000,
    };
  }
}

/** Retorna el access token vigente, o null si no hay token configurado. */
export async function getAccessToken(): Promise<string | null> {
  loadTokenFromEnv();

  if (!cachedToken) return null;

  // Si el token expira en menos de 5 minutos, intentamos renovarlo
  const fiveMinutes = 5 * 60 * 1000;
  if (Date.now() > cachedToken.expiresAt - fiveMinutes) {
    if (cachedToken.refreshToken) {
      try {
        await refreshAccessToken(cachedToken.refreshToken);
      } catch {
        // Si falla la renovación, devolvemos el token expirado igualmente
        // El caller manejará el 401
        console.error("[meli/auth] Falló la renovación del token");
      }
    }
  }

  return cachedToken?.accessToken ?? null;
}

/** Intercambia el authorization code por access + refresh tokens. */
export async function exchangeCodeForToken(
  code: string
): Promise<MeliTokenResponse> {
  const clientId = process.env.MELI_CLIENT_ID;
  const clientSecret = process.env.MELI_CLIENT_SECRET;
  const redirectUri = process.env.MELI_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Faltan variables de entorno: MELI_CLIENT_ID, MELI_CLIENT_SECRET o MELI_REDIRECT_URI"
    );
  }

  const response = await axios.post<MeliTokenResponse>(
    MELI_TOKEN_URL,
    new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );

  storeToken(response.data);
  return response.data;
}

/** Renueva el access token usando el refresh token. */
export async function refreshAccessToken(
  refreshToken: string
): Promise<MeliTokenResponse> {
  const clientId = process.env.MELI_CLIENT_ID;
  const clientSecret = process.env.MELI_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "Faltan variables de entorno: MELI_CLIENT_ID o MELI_CLIENT_SECRET"
    );
  }

  const response = await axios.post<MeliTokenResponse>(
    MELI_TOKEN_URL,
    new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );

  storeToken(response.data);
  return response.data;
}

/** Genera la URL de autorización OAuth para redirigir al usuario a MeLi. */
export function buildAuthorizationUrl(): string {
  const clientId = process.env.MELI_CLIENT_ID;
  const redirectUri = process.env.MELI_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    throw new Error(
      "Faltan variables de entorno: MELI_CLIENT_ID o MELI_REDIRECT_URI"
    );
  }

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
  });

  return `${MELI_AUTH_URL}?${params.toString()}`;
}

/** Persiste el token recibido en el store en memoria y en .env.local. */
function storeToken(tokenResponse: MeliTokenResponse): void {
  cachedToken = {
    accessToken: tokenResponse.access_token,
    refreshToken: tokenResponse.refresh_token ?? null,
    expiresAt: Date.now() + tokenResponse.expires_in * 1000,
  };
  // Persiste en .env.local para que sobreviva reinicios del servidor
  try {
    const envPath = join(process.cwd(), ".env.local");
    let content = readFileSync(envPath, "utf-8");
    content = content.replace(/^MELI_ACCESS_TOKEN=.*/m, `MELI_ACCESS_TOKEN=${tokenResponse.access_token}`);
    if (tokenResponse.refresh_token) {
      content = content.replace(/^MELI_REFRESH_TOKEN=.*/m, `MELI_REFRESH_TOKEN=${tokenResponse.refresh_token}`);
    }
    writeFileSync(envPath, content, "utf-8");
    console.log("[meli/auth] Token renovado y guardado en .env.local");
  } catch {
    console.warn("[meli/auth] No se pudo persistir el token en .env.local");
  }
}

/**
 * Fuerza la renovación del token usando el refresh token en memoria.
 * Llamado por el cliente HTTP cuando recibe un 401.
 */
export async function forceTokenRefresh(): Promise<void> {
  loadTokenFromEnv();
  const refreshToken = cachedToken?.refreshToken;
  if (!refreshToken) {
    throw new Error("No hay refresh token disponible para renovar el acceso.");
  }
  await refreshAccessToken(refreshToken);
}

/** Limpia el token del store (logout). */
export function clearToken(): void {
  cachedToken = null;
}

/** Indica si hay un token activo disponible. */
export function hasToken(): boolean {
  loadTokenFromEnv();
  return cachedToken !== null;
}
