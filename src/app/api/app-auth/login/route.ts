import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail, verifyPassword, initAdminUser } from "@/lib/auth/users";
import { signToken, SESSION_COOKIE } from "@/lib/auth/jwt";

export async function POST(req: NextRequest) {
  try {
    await initAdminUser();
  } catch (err) {
    console.error("[login] Error al conectar con MySQL:", err);
    return NextResponse.json(
      { error: "No se puede conectar a la base de datos. Verificá que MySQL esté corriendo y que las credenciales en .env.local sean correctas." },
      { status: 503 }
    );
  }

  let body: { email?: string; password?: string; remember?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido" }, { status: 400 });
  }

  const { email, password, remember = true } = body;
  if (!email || !password) {
    return NextResponse.json({ error: "Email y contraseña requeridos" }, { status: 400 });
  }

  const user = await findUserByEmail(email);
  if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Credenciales incorrectas" }, { status: 401 });
  }

  const token = await signToken({ id: user.id, email: user.email, name: user.name, role: user.role });

  const res = NextResponse.json({ ok: true, role: user.role, name: user.name });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    // Si recuerda: 30 días. Si no: cookie de sesión (se borra al cerrar el browser)
    ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
    path: "/",
  });
  return res;
}
