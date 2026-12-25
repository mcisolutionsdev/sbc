"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Api = { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
declare global {
  interface Window {
    turnstile?: Api;
  }
}

/** Ô chống bot của Cloudflare. Tự thêm ô ẩn "cf-turnstile-response" vào form đang chứa nó. */
export function Turnstile({ siteKey, attempt }: { siteKey: string; /** Đổi sau mỗi lần gửi, vì mã cũ không dùng lại được. */ attempt: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (status !== "ready" || !box.current || !window.turnstile) return;
    const id = window.turnstile.render(box.current, { sitekey: siteKey, language: "vi", theme: "light" });
    return () => window.turnstile?.remove(id);
  }, [status, siteKey, attempt]);

  return (
    <div className="turnstile">
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setStatus("ready")} onError={() => setStatus("error")} />
      <div ref={box} />
      {status === "error" && <p className="field-error">Không tải được ô chống bot. Anh chị tắt tiện ích chặn quảng cáo cho trang này rồi tải lại.</p>}
      <noscript>
        <p className="field-error">Trình duyệt cần bật JavaScript để gửi form này.</p>
      </noscript>
    </div>
  );
}
