import { cookies } from "next/headers";
import { verifyToken, SESSION_COOKIE } from "./jwt";
import type { SessionUser } from "./types";

/** Lee y verifica la sesión desde la cookie. Solo para Server Components y Route Handlers. */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new Error("No autenticado");
  return session;
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireSession();
  if (session.role !== "admin") throw new Error("Acceso denegado");
  return session;
}
