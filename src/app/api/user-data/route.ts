import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { supabase } from "@/lib/db/client";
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

  const { data: products } = await supabase
    .from("user_products")
    .select("url, internal_costs, position")
    .eq("user_id", session.id)
    .order("position", { ascending: true });

  const { data: sellers } = await supabase
    .from("watched_sellers")
    .select("nickname, position")
    .eq("user_id", session.id)
    .order("position", { ascending: true });

  return NextResponse.json({
    products: (products ?? []).map((p: DbProduct) => ({
      url: p.url,
      internalCosts: p.internal_costs ? JSON.parse(p.internal_costs) : null,
    })),
    watchers: (sellers ?? []).map((s: DbSeller) => s.nickname),
  });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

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

  await supabase.from("user_products").delete().eq("user_id", session.id);

  if (products.length > 0) {
    await supabase.from("user_products").insert(
      products.map((p, i) => ({
        id:             crypto.randomUUID(),
        user_id:        session.id,
        url:            p.url,
        internal_costs: p.internalCosts ? JSON.stringify(p.internalCosts) : null,
        position:       i,
      }))
    );
  }

  await supabase.from("watched_sellers").delete().eq("user_id", session.id);

  if (watchers.length > 0) {
    await supabase.from("watched_sellers").insert(
      watchers.map((nickname, i) => ({
        id:       crypto.randomUUID(),
        user_id:  session.id,
        nickname,
        position: i,
      }))
    );
  }

  return NextResponse.json({ ok: true });
}
