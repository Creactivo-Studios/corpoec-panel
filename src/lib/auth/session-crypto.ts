export const SESSION_COOKIE_NAME = "corpoec_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface SessionPayload {
  email: string;
  name: string;
  role: "admin";
  exp: number;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
    const binary = atob(normalized + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  payload: SessionPayload,
  secret: string
): Promise<string> {
  const enc = new TextEncoder();
  const body = bytesToBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return `${body}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(
  token: string,
  secret: string
): Promise<SessionPayload | null> {
  if (!token || !secret || secret.length < 16) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [body, sigPart] = parts;
  if (!body || !sigPart) return null;

  const sigBytes = base64UrlToBytes(sigPart);
  if (!sigBytes) return null;

  const enc = new TextEncoder();
  const key = await importHmacKey(secret);
  const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
  new Uint8Array(sigBuffer).set(sigBytes);
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBuffer,
    enc.encode(body)
  );
  if (!valid) return null;

  const bodyBytes = base64UrlToBytes(body);
  if (!bodyBytes) return null;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(bodyBytes)) as Partial<SessionPayload>;
    if (
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      parsed.role !== "admin" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}
