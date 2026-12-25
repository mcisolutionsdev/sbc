const HOSTS = new Set(["www.youtube-nocookie.com", "www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"]);

/** Lấy mã video từ liên kết YouTube, null nếu không phải liên kết hợp lệ. */
export function youtubeId(url: string): string | null {
  if (!URL.canParse(url)) return null;
  const u = new URL(url);
  if (u.protocol !== "https:" || !HOSTS.has(u.hostname)) return null;
  const [first, second] = u.pathname.split("/").filter(Boolean);
  const id =
    u.hostname === "youtu.be"
      ? first
      : first === "watch"
        ? u.searchParams.get("v")
        : first && ["embed", "shorts", "live"].includes(first)
          ? second
          : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;
