"use server";

import { redirect } from "next/navigation";
import { clientIpHash } from "@/lib/client-ip";
import { getDb } from "@/lib/db";
import { failed, type ActionState } from "@/lib/form";
import { login } from "./service";
import { clearSession, LOGIN_PATH, setSessionCookie } from "./session";

export async function loginAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const username = form.get("username");
  const password = form.get("password");
  if (typeof username !== "string" || typeof password !== "string" || password.length > 200) return failed("Tên đăng nhập hoặc mật khẩu không đúng.");
  const result = await login(getDb(), { username, password, ipHash: await clientIpHash(), now: new Date() });
  if (!result.ok) return failed(result.error);
  await setSessionCookie(result.token, result.expiresAt);
  redirect("/admin");
}

export async function logoutAction() {
  await clearSession();
  redirect(LOGIN_PATH);
}
