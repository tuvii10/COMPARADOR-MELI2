import { NextRequest, NextResponse } from "next/server";
import { getAllUsers, createUser } from "@/lib/auth/users";
import { requireAdmin } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }
  return NextResponse.json(await getAllUsers());
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  let body: { email?: string; name?: string; password?: string; role?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido" }, { status: 400 });
  }

  const { email, name, password, role } = body;
  if (!email || !name || !password || !role) {
    return NextResponse.json({ error: "Todos los campos son requeridos" }, { status: 400 });
  }
  if (role !== "admin" && role !== "operator") {
    return NextResponse.json({ error: "Rol inválido" }, { status: 400 });
  }

  try {
    const user = await createUser({ email, name, password, role });
    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 409 });
  }
}
