import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { query, execute } from "@/lib/db/client";
import { initDb } from "@/lib/db/schema";
import type { InternalCosts } from "@/lib/app-types";

interface DbProduct {
  url: string;
  internal_costs: string | null;
  position: number;
}

interface DbSeller {
  nickname: string;
  position: number;
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  await initDb();

  const products = await query<DbProduct>(
    `SELECT url, internal_costs, position FROM user_products WHERE user_id = ? ORDER BY position ASC`,
    [session.id]
  );

  const sellers = await query<DbSeller>(
    `SELECT nickname, position FROM watched_sellers WHERE user_id = ? ORDER BY position ASC`,
    [session.id]
  );

  return NextResponse.json({
    products: products.map((p) => ({
      url: p.url,
      internalCosts: p.internal_costs ? JSON.parse(p.internal_costs) : null,
    })),
    watchers: sellers.map((s) => s.nickname),
  });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  await initDb();

  let body: {
    products?: { url: string; internalCosts: InternalCosts | null }[];
    watchers?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido" }, { status: 400 });
  }

  const { products = [], watchers = [] } = body;

  // Reemplazar productos del usuario
  await execute(`DELETE FROM user_products WHERE user_id = ?`, [session.id]);
  for (let i = 0; i < products.length; i++) {
    const p = products[i]!;
    await execute(
      `INSERT INTO user_products (id, user_id, url, internal_costs, position) VALUES (?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        session.id,
        p.url,
        p.internalCosts ? JSON.stringify(p.internalCosts) : null,
        i,
      ]
    );
  }

  // Reemplazar vendedores seguidos
  await execute(`DELETE FROM watched_sellers WHERE user_id = ?`, [session.id]);
  for (let i = 0; i < watchers.length; i++) {
    await execute(
      `INSERT INTO watched_sellers (id, user_id, nickname, position) VALUES (?, ?, ?, ?)`,
      [crypto.randomUUID(), session.id, watchers[i], i]
    );
  }

  return NextResponse.json({ ok: true });
}
