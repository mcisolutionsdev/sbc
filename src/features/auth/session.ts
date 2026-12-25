import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site";
import { endSession, findSession } from "./service";

const isSecure = () => siteUrl().startsWith("https://");
const cookieName = () => (isSecure() ? "__Host-sbc_admin" : "sbc_admin");
export const LOGIN_PATH = "/admin/dang-nhap";

export async function setSessionCookie(token: string, expires: Date) {
  (await cookies()).set(cookieName(), token, { httpOnly: true, secure: isSecure(), sameSite: "lax", path: "/", expires });
}

export const currentAdmin = cache(async () => {
  const token = (await cookies()).get(cookieName())?.value;
  return token ? findSession(getDb(), token, new Date()) : null;
});

/** Gọi ở đầu mọi trang và mọi thao tác admin. Layout không đủ, vì thao tác có thể được gọi thẳng. */
export async function requireAdmin() {
  return (await currentAdmin()) ?? redirect(LOGIN_PATH);
}

export async function clearSession() {
  const store = await cookies();
  const token = store.get(cookieName())?.value;
  if (token) await endSession(getDb(), token);
  store.delete({ name: cookieName(), path: "/", secure: isSecure() });
}
