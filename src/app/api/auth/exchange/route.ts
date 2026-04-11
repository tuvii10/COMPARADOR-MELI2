/**
 * GET /api/auth/exchange?code=XXXX
 *
 * Endpoint de uso único para obtener el access token durante el setup inicial.
 * El usuario copia el `code` de la URL de redirect de Google y lo pega acá.
 */

import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const code = new URL(req.url).searchParams.get("code");

  if (!code) {
    return NextResponse.json(
      { error: "Falta el parámetro ?code=..." },
      { status: 400 }
    );
  }

  const clientId = process.env.MELI_CLIENT_ID;
  const clientSecret = process.env.MELI_CLIENT_SECRET;
  const redirectUri = process.env.MELI_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.json(
      { error: "Faltan variables de entorno en .env.local" },
      { status: 500 }
    );
  }

  try {
    const response = await axios.post(
      "https://api.mercadolibre.com/oauth/token",
      new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token, refresh_token, expires_in } = response.data;

    // Mostrar los tokens para que el usuario los copie al .env.local
    return NextResponse.json({
      ok: true,
      message: "Token obtenido correctamente. Copiá estos valores a tu .env.local",
      access_token,
      refresh_token,
      expires_in_hours: Math.round(expires_in / 3600),
    });
  } catch (err) {
    const message =
      axios.isAxiosError(err)
        ? JSON.stringify(err.response?.data ?? err.message)
        : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
