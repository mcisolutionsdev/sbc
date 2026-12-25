const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** null nghĩa là chưa bật: form vẫn gửi được, chỉ còn ô bẫy bot và giới hạn số lần gửi. */
export function turnstileConfig(env: Record<string, string | undefined> = process.env) {
  const { TURNSTILE_SITE_KEY: siteKey, TURNSTILE_SECRET_KEY: secret } = env;
  return siteKey && secret ? { siteKey, secret } : null;
}

/** Mỗi mã chỉ dùng được một lần. Cloudflare không trả lời thì ném lỗi, để nơi gọi mời khách gửi lại. */
export async function verifyTurnstile(secret: string, token: unknown, request: typeof fetch = fetch): Promise<boolean> {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const response = await request(VERIFY_URL, {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8_000),
  });
  const result = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
  const codes = result["error-codes"] ?? [];
  // Sai khoá là lỗi cấu hình của web, không phải do khách.
  if (codes.some((code) => code.includes("secret"))) throw new Error(`Turnstile từ chối khoá bí mật: ${codes.join(", ")}`);
  return result.success === true;
}
