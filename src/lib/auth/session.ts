import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/auth/session-crypto";

export { SESSION_COOKIE_NAME, type SessionPayload };

export function getSessionSecret(): string {
  const secret = process.env.PANEL_SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error("PANEL_SESSION_SECRET debe tener al menos 16 caracteres");
  }
  return secret;
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const secret = process.env.PANEL_SESSION_SECRET?.trim();
  if (!secret) return null;
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySessionToken(raw, secret);
}

export async function requireSession(): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function setSessionCookie(user: {
  email: string;
  name: string;
  role: "admin";
}): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = await signSessionToken({ ...user, exp }, getSessionSecret());
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}
