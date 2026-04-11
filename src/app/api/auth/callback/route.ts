/**
 * GET /api/auth/callback
 * Maneja el callback de OAuth de Mercado Libre.
 * MeLi redirige acá con ?code=XXXX después de que el usuario autoriza.
 */

import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForToken } from "@/lib/meli/auth";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  // El usuario rechazó la autorización
  if (error) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    return NextResponse.redirect(`${appUrl}?auth_error=${encodeURIComponent(error)}`);
  }

  if (!code) {
    return NextResponse.json(
      { error: "No se recibió el código de autorización" },
      { status: 400 }
    );
  }

  try {
    await exchangeCodeForToken(code);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    return NextResponse.redirect(`${appUrl}?auth_success=1`);
  } catch (err) {
    console.error("[auth/callback] Error al intercambiar token:", err);
    const message =
      err instanceof Error ? err.message : "Error al obtener el token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
