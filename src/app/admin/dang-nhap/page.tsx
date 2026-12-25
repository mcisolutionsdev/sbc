import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ActionForm, Input, Submit } from "@/components/admin/ActionForm";
import { loginAction } from "@/features/auth/actions";
import { currentAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="login">
      <section className="panel">
        <Image src="/logo.png" alt="SBC" width={78} height={36} priority />
        <h1>Đăng nhập quản trị</h1>
        <ActionForm action={loginAction}>
          <Input name="email" label="Email" type="email" autoComplete="username" wide />
          <Input name="password" label="Mật khẩu" type="password" autoComplete="current-password" wide />
          <Submit>Đăng nhập</Submit>
        </ActionForm>
      </section>
    </main>
  );
}
