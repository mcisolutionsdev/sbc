import "dotenv/config";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { MIN_PASSWORD } from "../src/features/auth/password";
import { saveAdmin } from "../src/features/auth/service";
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

const email = normalizeEmail(await ask("Email đăng nhập: "));
const name = (await ask("Tên hiển thị: ")).trim();
const password = await ask(`Mật khẩu (ít nhất ${MIN_PASSWORD} ký tự, không hiện khi gõ): `, true);
const again = await ask("Nhập lại mật khẩu: ", true);
rl.close();

const problem = !email
  ? "Email chưa đúng."
  : !name
    ? "Chưa nhập tên."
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
await saveAdmin(db, { email: email!, name, password });
await db.$disconnect();
console.log(`Đã lưu tài khoản ${email}. Đăng nhập tại /admin`);
