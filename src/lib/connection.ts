const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Đổi DATABASE_URL thành cấu hình kết nối của driver mariadb. */
export function connectionConfig(url: string | undefined) {
  if (!url) throw new Error("Thiếu DATABASE_URL. Chép .env.example thành .env rồi điền thông tin MySQL.");
  const u = new URL(url);
  return {
    host: u.hostname.replace(/^\[|\]$/g, ""),
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.slice(1)),
    connectionLimit: Number(u.searchParams.get("connection_limit") ?? 10),
    // MySQL 8 cần khoá này khi đăng nhập không qua TLS. Lấy khoá qua mạng ngoài
    // có thể bị nghe lén nên chỉ bật khi database nằm trên cùng máy.
    allowPublicKeyRetrieval: LOCAL_HOSTS.has(u.hostname),
    ...(u.searchParams.get("sslaccept") === "strict" ? { ssl: true } : {}),
  };
}
