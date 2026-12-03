"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginSchema } from "@/lib/validation/schemas";
import { authenticatePanelUser } from "@/lib/auth/users";
import {
  clearSessionCookie,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  checkLoginRateLimit,
  clearFailedLogin,
  extractClientIp,
  recordFailedLogin,
} from "@/lib/auth/rate-limit";

export interface LoginActionState {
  error: string | null;
}

export async function loginAction(
  _prev: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const hdrs = await headers();
  const clientIp = extractClientIp(hdrs.get("x-forwarded-for"));
  const rate = checkLoginRateLimit(clientIp);
  if (!rate.allowed) {
    return {
      error: `Demasiados intentos fallidos. Intenta nuevamente en ${Math.ceil(rate.retryAfterSec / 60)} minutos.`,
    };
  }

  const parsed = LoginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    recordFailedLogin(clientIp);
    return { error: "Ingresa un correo y contraseña válidos." };
  }

  const user = authenticatePanelUser(parsed.data.email, parsed.data.password);
  if (!user) {
    recordFailedLogin(clientIp);
    return { error: "Credenciales incorrectas." };
  }

  clearFailedLogin(clientIp);
  await setSessionCookie(user);
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
