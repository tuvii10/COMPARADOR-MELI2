/**
 * Servicio para obtener información de vendedores (usuarios) de MercadoLibre.
 *
 * Endpoints:
 *   - GET /users/{user_id}          → info de un vendedor
 *   - GET /users?ids={id1},{id2}    → multiget (máx 20 por request)
 */

import { meliGet } from "./client";
import type { MeliUser } from "./types";

// ─── Fetch individual ─────────────────────────────────────────────────────────

export async function getUserById(userId: number): Promise<MeliUser> {
  return meliGet<MeliUser>(`/users/${userId}`);
}

// ─── Fetch batch (hasta 20 IDs por request) ───────────────────────────────────

type MultiGetUserResponse = Array<{
  code: number;
  body: MeliUser;
}>;

/**
 * Trae la información de múltiples vendedores en paralelo-batches.
 * Retorna un Map sellerId → MeliUser para acceso O(1) al hacer merge.
 */
export async function getUsersByIds(
  userIds: number[]
): Promise<Map<number, MeliUser>> {
  if (userIds.length === 0) return new Map();

  const unique = [...new Set(userIds)];
  const BATCH_SIZE = 20;
  const userMap = new Map<number, MeliUser>();

  for (let i = 0; i < unique.length; i += BATCH_SIZE) {
    const batch = unique.slice(i, i + BATCH_SIZE);
    const batchMap = await fetchUsersBatch(batch);
    batchMap.forEach((user, id) => userMap.set(id, user));
  }

  return userMap;
}

async function fetchUsersBatch(
  userIds: number[]
): Promise<Map<number, MeliUser>> {
  const data = await meliGet<MultiGetUserResponse>("/users", {
    ids: userIds.join(","),
  });

  const map = new Map<number, MeliUser>();
  data
    .filter((entry) => entry.code === 200)
    .forEach((entry) => map.set(entry.body.id, entry.body));

  return map;
}
