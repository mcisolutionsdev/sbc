import "dotenv/config";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { MIN_PASSWORD } from "../src/features/auth/password";
import { normalizeUsername, saveAdmin } from "../src/features/auth/service";
import { normalizeEmail } from "../src/lib/contact";
import { getDb } from "../src/lib/db";

let muted = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();

async function ask(question: string, secret = false) {
  if (secret) process.stdout.write(question);
  muted = secret;
  rl.setPrompt(secret ? "" : question);
  rl.prompt();
  const { value = "" } = await lines.next();
  muted = false;
  if (secret) process.stdout.write("\n");
  return value;
}

const username = normalizeUsername((await ask("Tên đăng nhập (Enter để dùng admin): ")) || "admin");
const email = normalizeEmail(await ask("Email nhận thư gửi thử: "));
const name = (await ask("Tên hiển thị: ")).trim();
const password = await ask(`Mật khẩu (ít nhất ${MIN_PASSWORD} ký tự, không hiện khi gõ): `, true);
const again = await ask("Nhập lại mật khẩu: ", true);
rl.close();

const problem = !username
  ? "Tên đăng nhập cần ít nhất 3 ký tự, chỉ gồm chữ không dấu, số và . _ @ + -"
  : !email
    ? "Email chưa đúng."
    : !name
      ? "Chưa nhập tên hiển thị."
      : password.length < MIN_PASSWORD
        ? `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`
        : password !== again
          ? "Hai lần nhập mật khẩu không giống nhau."
          : null;
if (problem) {
  console.error(problem);
  process.exit(1);
}
const db = getDb();
await saveAdmin(db, { username: username!, email: email!, name, password });
await db.$disconnect();
console.log(`Đã lưu tài khoản ${username}. Đăng nhập tại /admin`);
