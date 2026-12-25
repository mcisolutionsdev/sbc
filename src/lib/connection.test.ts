import { describe, expect, it } from "vitest";
import { connectionConfig } from "./connection";

describe("connectionConfig", () => {
  it("giải mã ký tự đặc biệt trong mật khẩu", () => {
    expect(connectionConfig("mysql://sbc:p%40ss%2F1@localhost/sbc")).toMatchObject({
      host: "localhost", port: 3306, user: "sbc", password: "p@ss/1", database: "sbc",
    });
  });
  it("chỉ lấy khoá công khai của máy chủ khi database nằm trên cùng máy", () => {
    expect(connectionConfig("mysql://u:p@127.0.0.1:3307/x").allowPublicKeyRetrieval).toBe(true);
    expect(connectionConfig("mysql://u:p@db.example.com/x").allowPublicKeyRetrieval).toBe(false);
  });
  it("bật TLS khi địa chỉ có sslaccept=strict", () => {
    expect(connectionConfig("mysql://u:p@db.example.com/x?sslaccept=strict").ssl).toBe(true);
    expect(connectionConfig("mysql://u:p@localhost/x").ssl).toBeUndefined();
  });
  it("vẫn mã hoá khi chấp nhận chứng chỉ tự ký của MySQL cùng máy", () => {
    expect(connectionConfig("mysql://u:p@127.0.0.1/x?sslaccept=accept_invalid_certs").ssl).toEqual({ rejectUnauthorized: false });
  });
  it("báo lỗi dễ hiểu khi thiếu cấu hình", () => {
    expect(() => connectionConfig(undefined)).toThrow(/DATABASE_URL/);
  });
});
