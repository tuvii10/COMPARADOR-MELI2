/**
 * GET /api/auth/login
 * Redirige al usuario al formulario de autorización de Mercado Libre.
 */

import { NextResponse } from "next/server";
import { buildAuthorizationUrl } from "@/lib/meli/auth";

export async function GET(): Promise<NextResponse> {
  try {
    const authUrl = buildAuthorizationUrl();
    return NextResponse.redirect(authUrl);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error de configuración OAuth";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
