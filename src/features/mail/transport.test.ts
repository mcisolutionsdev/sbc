import { simpleParser, type ParsedMail } from "mailparser";
import { SMTPServer } from "smtp-server";
import { afterAll, beforeAll, expect, it } from "vitest";
import { mailConfig } from "./config";
import { classifyError, createSender } from "./transport";

const inbox: { to: string[]; mail: ParsedMail }[] = [];
const server = new SMTPServer({
  disabledCommands: ["STARTTLS"],
  allowInsecureAuth: true,
  onAuth: (auth, _s, done) => (auth.password === "thu" ? done(null, { user: "x" }) : done(new Error("sai mật khẩu"))),
  onRcptTo: (address, _s, done) => (address.address.startsWith("khong-co") ? done(Object.assign(new Error("no such user"), { responseCode: 550 })) : done()),
  onData: (stream, session, done) =>
    void simpleParser(stream).then((mail) => {
      inbox.push({ to: session.envelope.rcptTo.map((r) => r.address), mail });
      done();
    }),
});
let port = 0;
beforeAll(() => new Promise<void>((resolve) => { const l = server.listen(0, "127.0.0.1", () => { port = (l.address() as { port: number }).port; resolve(); }); }));
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const sender = (password = "thu") => createSender(mailConfig({ SMTP_HOST: "127.0.0.1", SMTP_PORT: String(port), SMTP_USER: "clb@example.org", SMTP_PASSWORD: password })!);
const email = { id: 5, toAddress: "an@example.org", subject: "Kết nối giao thương 🤝", html: "<p>Chào anh chị</p>", text: "Chào anh chị", ics: "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n", unsubscribeUrl: "https://sbc.example/api/huy-nhan-tin?ma=a" };

it("gửi qua SMTP thật, tiếng Việt và tệp lịch còn nguyên", async () => {
  const { send, close } = sender();
  await send(email);
  close();
  const { to, mail } = inbox[0]!;
  expect(to).toEqual(["an@example.org"]);
  expect(mail.subject).toBe(email.subject);
  expect(mail.from?.text).toBe('"SBC Đại Việt" <clb@example.org>');
  expect(mail.text).toContain("Chào anh chị");
  expect(mail.attachments.some((a) => a.filename === "lich.ics")).toBe(true);
  // mailparser gộp mọi header List-* vào một mục nên phải xem dòng gốc.
  const raw = mail.headerLines.map((h) => h.line);
  expect(raw).toContain("List-Unsubscribe-Post: List-Unsubscribe=One-Click");
  expect(raw).toContain(`List-Unsubscribe: <${email.unsubscribeUrl}>`);
});

it("phân biệt lỗi người nhận với lỗi máy chủ", async () => {
  const ok = sender();
  await expect(ok.send({ ...email, toAddress: "khong-co@example.org" })).rejects.toSatisfy((e) => classifyError(e) === "recipient-permanent");
  ok.close();
  const wrong = sender("sai");
  await expect(wrong.send(email)).rejects.toSatisfy((e) => classifyError(e) === "server");
  wrong.close();
});

it("thiếu cấu hình thì coi như chưa bật gửi mail", () => expect(mailConfig({ SMTP_HOST: "x", SMTP_USER: "y" })).toBeNull());
