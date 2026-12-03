import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const PanelUserSchema = z
  .object({
    email: z.string().email(),
    name: z.string().min(1),
    role: z.literal("admin").default("admin"),
    passwordHash: z.string().startsWith("scrypt$"),
  })
  .strict();

const PanelUsersArraySchema = z.array(PanelUserSchema);

export type PanelUser = z.infer<typeof PanelUserSchema>;

export function hashPassword(plain: string, salt?: string): string {
  const effectiveSalt = salt ?? randomBytes(16).toString("hex");
  const derived = scryptSync(plain, effectiveSalt, 64).toString("hex");
  return `scrypt$${effectiveSalt}$${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = scryptSync(plain, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function loadConfiguredUsers(): PanelUser[] {
  const raw = process.env.PANEL_USERS_JSON?.trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    const validated = PanelUsersArraySchema.safeParse(parsed);
    return validated.success ? validated.data : [];
  } catch {
    return [];
  }
}

export function authenticatePanelUser(
  email: string,
  password: string
): Omit<PanelUser, "passwordHash"> | null {
  const normalized = email.trim().toLowerCase();
  const users = loadConfiguredUsers();
  const user = users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return { email: user.email, name: user.name, role: user.role };
}
