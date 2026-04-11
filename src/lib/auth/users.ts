import bcrypt from "bcryptjs";
import { query, queryOne, execute } from "../db/client";
import { initDb } from "../db/schema";
import type { User, UserPublic } from "./types";

interface DbUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: "admin" | "operator";
  active: number;
  created_at: string;
}

async function ensureInit() {
  await initDb();
}

function toPublic(row: DbUser): UserPublic {
  return {
    id:        row.id,
    email:     row.email,
    name:      row.name,
    role:      row.role,
    active:    row.active === 1,
    createdAt: row.created_at,
  };
}

function toUser(row: DbUser): User {
  return { ...toPublic(row), passwordHash: row.password_hash };
}

/** Crea el admin inicial si no existe ninguno. */
export async function initAdminUser(): Promise<void> {
  await ensureInit();
  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM users WHERE role = 'admin' LIMIT 1`
  );
  if (existing) return;

  const email    = process.env.ADMIN_EMAIL    ?? "admin@admin.com";
  const password = process.env.ADMIN_PASSWORD ?? "admin123";

  await execute(
    `INSERT INTO users (id, email, name, password_hash, role, active) VALUES (?, ?, ?, ?, 'admin', 1)`,
    [crypto.randomUUID(), email, "Administrador", bcrypt.hashSync(password, 10)]
  );
  console.log(`[auth] Admin creado: ${email}`);
}

export async function findUserByEmail(email: string): Promise<User | null> {
  await ensureInit();
  const row = await queryOne<DbUser>(
    `SELECT * FROM users WHERE email = ? LIMIT 1`,
    [email.toLowerCase()]
  );
  return row ? toUser(row) : null;
}

export async function findUserById(id: string): Promise<User | null> {
  await ensureInit();
  const row = await queryOne<DbUser>(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id]);
  return row ? toUser(row) : null;
}

export async function getAllUsers(): Promise<UserPublic[]> {
  await ensureInit();
  const rows = await query<DbUser>(`SELECT * FROM users ORDER BY created_at ASC`);
  return rows.map(toPublic);
}

export async function createUser(data: {
  email: string; name: string; password: string; role: "admin" | "operator";
}): Promise<UserPublic> {
  await ensureInit();
  const exists = await findUserByEmail(data.email);
  if (exists) throw new Error("El email ya está registrado");

  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO users (id, email, name, password_hash, role, active) VALUES (?, ?, ?, ?, ?, 1)`,
    [id, data.email.toLowerCase().trim(), data.name.trim(), bcrypt.hashSync(data.password, 10), data.role]
  );
  const row = await queryOne<DbUser>(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id]);
  return toPublic(row!);
}

export async function updateUser(
  id: string,
  data: Partial<{ name: string; email: string; password: string; role: "admin" | "operator"; active: boolean }>
): Promise<UserPublic> {
  await ensureInit();
  const sets: string[]  = [];
  const vals: unknown[] = [];

  if (data.name    !== undefined) { sets.push("name = ?");          vals.push(data.name.trim()); }
  if (data.email   !== undefined) { sets.push("email = ?");         vals.push(data.email.toLowerCase().trim()); }
  if (data.password)              { sets.push("password_hash = ?"); vals.push(bcrypt.hashSync(data.password, 10)); }
  if (data.role    !== undefined) { sets.push("role = ?");          vals.push(data.role); }
  if (data.active  !== undefined) { sets.push("active = ?");        vals.push(data.active ? 1 : 0); }

  if (sets.length > 0) {
    vals.push(id);
    await execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, vals);
  }

  const row = await queryOne<DbUser>(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id]);
  if (!row) throw new Error("Usuario no encontrado");
  return toPublic(row);
}

export async function deleteUser(id: string): Promise<void> {
  await ensureInit();
  const user = await findUserById(id);
  if (!user) throw new Error("Usuario no encontrado");

  if (user.role === "admin") {
    const rows = await query<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND active = 1`
    );
    const cnt = rows[0]?.cnt ?? 0;
    if (cnt <= 1) throw new Error("No podés eliminar el único administrador activo");
  }

  await execute(`DELETE FROM users WHERE id = ?`, [id]);
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}
