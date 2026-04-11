import { SignJWT, jwtVerify } from "jose";
import type { SessionUser } from "./types";

const secret = () =>
  new TextEncoder().encode(
    process.env.JWT_SECRET ?? "meli-comparador-jwt-secret-change-in-prod"
  );

export const SESSION_COOKIE = "meli-session";
export const SESSION_DURATION = "30d";

export async function signToken(user: SessionUser): Promise<string> {
  return new SignJWT({ id: user.id, email: user.email, name: user.name, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_DURATION)
    .sign(secret());
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}
