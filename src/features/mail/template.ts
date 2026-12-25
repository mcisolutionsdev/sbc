import { formatDate, vnDate, vnTime, weekday } from "@/lib/dates";
import { SITE_NAME } from "@/lib/site";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type MailEvent = { slug: string; title: string; startsAt: Date; endsAt: Date; place: string; joinUrl?: string | null };

export type MailContent = {
  heading: string;
  /** Mỗi đoạn cách nhau một dòng trống. */
  message: string;
  event?: MailEvent;
  button?: { label: string; url: string };
  unsubscribeUrl?: string;
};

const eventFacts = (e: MailEvent): [string, string][] => [
  ["Sự kiện", e.title],
  ["Ngày", `${weekday(vnDate(e.startsAt))}, ${formatDate(vnDate(e.startsAt))}`],
  ["Giờ Việt Nam", `${vnTime(e.startsAt)} – ${vnTime(e.endsAt)}`],
  ["Địa điểm", e.place],
];

export function renderEmail({ heading, message, event, button, unsubscribeUrl }: MailContent, siteUrl: string) {
  const paragraphs = message.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const facts = event ? eventFacts(event) : [];
  const e = escapeHtml;
  const p = (html: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#263d36">${html}</p>`;

  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(heading)}</title></head>
<body style="margin:0;padding:0;background:#f2f6f3">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f6f3"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:Arial,Helvetica,sans-serif">
<tr><td style="background:#07543f;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold">${e(SITE_NAME)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 18px;font-size:23px;line-height:1.35;color:#142f29">${e(heading)}</h1>
${paragraphs.map((t) => p(e(t).replace(/\n/g, "<br>"))).join("\n")}
${
  facts.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;background:#eef6f1;border-radius:10px">${facts
        .map(
          ([k, v], i) =>
            `<tr><td style="padding:${i ? 5 : 16}px 0 ${i === facts.length - 1 ? 16 : 5}px 18px;width:112px;font-size:14px;color:#566b65;vertical-align:top">${e(k)}</td><td style="padding:${i ? 5 : 16}px 18px ${i === facts.length - 1 ? 16 : 5}px 8px;font-size:15px;font-weight:bold;color:#142f29">${e(v)}</td></tr>`,
        )
        .join("")}</table>`
    : ""
}
${event?.joinUrl ? p(`Link tham dự: <a href="${e(event.joinUrl)}" style="color:#07664f">${e(event.joinUrl)}</a>`) : ""}
${button ? `<p style="margin:0"><a href="${e(button.url)}" style="display:inline-block;padding:13px 24px;background:#07664f;border-radius:8px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">${e(button.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:18px 28px 24px;border-top:1px solid #e2eae5;font-size:13px;line-height:1.6;color:#66786f">Câu lạc bộ doanh nhân ${e(SITE_NAME)} · <a href="${e(siteUrl)}" style="color:#07664f">${e(siteUrl.replace(/^https?:\/\//, ""))}</a>${
    unsubscribeUrl ? `<br>Anh chị nhận email này vì là hội viên CLB. <a href="${e(unsubscribeUrl)}" style="color:#66786f">Ngừng nhận email</a>` : ""
  }</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    heading,
    ...paragraphs,
    facts.map(([k, v]) => `${k}: ${v}`).join("\n"),
    event?.joinUrl ? `Link tham dự: ${event.joinUrl}` : "",
    button ? `${button.label}: ${button.url}` : "",
    `--\nCâu lạc bộ doanh nhân ${SITE_NAME}\n${siteUrl}`,
    unsubscribeUrl ? `Ngừng nhận email: ${unsubscribeUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return { html, text };
}
