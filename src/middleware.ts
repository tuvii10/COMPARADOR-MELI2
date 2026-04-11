import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "meli-comparador-jwt-secret-change-in-prod"
);

const PUBLIC = ["/login", "/api/app-auth/login"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Rutas públicas
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();

  // Assets de Next.js
  if (pathname.startsWith("/_next") || pathname === "/favicon.ico") return NextResponse.next();

  const token = req.cookies.get("meli-session")?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  let payload: { role?: string } | null = null;
  try {
    const result = await jwtVerify(token, secret);
    payload = result.payload as { role?: string };
  } catch {
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.set("meli-session", "", { maxAge: 0, path: "/" });
    return res;
  }

  // Solo admin puede acceder a /admin
  if (pathname.startsWith("/admin") && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
