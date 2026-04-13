import bcrypt from "bcryptjs";
import { supabase } from "../db/client";
import type { User, UserPublic } from "./types";

interface DbUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: "admin" | "operator";
  active: boolean;
  created_at: string;
}

function toPublic(row: DbUser): UserPublic {
  return {
    id:        row.id,
    email:     row.email,
    name:      row.name,
    role:      row.role,
    active:    row.active,
    createdAt: row.created_at,
  };
}

function toUser(row: DbUser): User {
  return { ...toPublic(row), passwordHash: row.password_hash };
}

/** Crea el admin inicial si no existe ninguno. */
export async function initAdminUser(): Promise<void> {
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();

  if (existing) return;

  const email    = process.env.ADMIN_EMAIL    ?? "admin@admin.com";
  const password = process.env.ADMIN_PASSWORD ?? "admin123";

  const { error } = await supabase.from("users").insert({
    id:            crypto.randomUUID(),
    email,
    name:          "Administrador",
    password_hash: bcrypt.hashSync(password, 10),
    role:          "admin",
    active:        true,
  });

  if (error) throw new Error(error.message);
  console.log(`[auth] Admin creado: ${email}`);
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("email", email.toLowerCase())
    .limit(1)
    .maybeSingle();

  return data ? toUser(data as DbUser) : null;
}

export async function findUserById(id: string): Promise<User | null> {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .limit(1)
    .maybeSingle();

  return data ? toUser(data as DbUser) : null;
}

export async function getAllUsers(): Promise<UserPublic[]> {
  const { data } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => toPublic(row as DbUser));
}

export async function createUser(data: {
  email: string; name: string; password: string; role: "admin" | "operator";
}): Promise<UserPublic> {
  const exists = await findUserByEmail(data.email);
  if (exists) throw new Error("El email ya está registrado");

  const id = crypto.randomUUID();
  const { error } = await supabase.from("users").insert({
    id,
    email:         data.email.toLowerCase().trim(),
    name:          data.name.trim(),
    password_hash: bcrypt.hashSync(data.password, 10),
    role:          data.role,
    active:        true,
  });

  if (error) throw new Error(error.message);

  const row = await findUserById(id);
  if (!row) throw new Error("Error al crear usuario");
  const { passwordHash: _, ...publicRow } = row;
  return publicRow;
}

export async function updateUser(
  id: string,
  data: Partial<{ name: string; email: string; password: string; role: "admin" | "operator"; active: boolean }>
): Promise<UserPublic> {
  const updates: Record<string, unknown> = {};

  if (data.name     !== undefined) updates.name          = data.name.trim();
  if (data.email    !== undefined) updates.email         = data.email.toLowerCase().trim();
  if (data.password)               updates.password_hash = bcrypt.hashSync(data.password, 10);
  if (data.role     !== undefined) updates.role          = data.role;
  if (data.active   !== undefined) updates.active        = data.active;

  if (Object.keys(updates).length > 0) {
    const { error } = await supabase.from("users").update(updates).eq("id", id);
    if (error) throw new Error(error.message);
  }

  const row = await findUserById(id);
  if (!row) throw new Error("Usuario no encontrado");
  return toPublic(row as unknown as DbUser);
}

export async function deleteUser(id: string): Promise<void> {
  const user = await findUserById(id);
  if (!user) throw new Error("Usuario no encontrado");

  if (user.role === "admin") {
    const { count } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("active", true);

    if ((count ?? 0) <= 1) throw new Error("No podés eliminar el único administrador activo");
  }

  await supabase.from("users").delete().eq("id", id);
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}
