# Trang câu lạc bộ SBC Đại Việt: kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Website công khai của SBC Đại Việt theo bản demo, đọc và ghi MySQL, chuẩn SEO.

**Architecture:** Một dự án Next.js App Router. Trang dựng ở máy chủ theo từng yêu cầu nên build không cần database. Logic thuần (ngày giờ, báo cáo, kiểm tra form) tách khỏi truy vấn để kiểm thử được. Form dùng Server Action.

**Tech Stack:** Next 16.5.3, React 19.3.1, Prisma 7.10.1 với `@prisma/adapter-mariadb`, MySQL 8, TypeScript 6.0.3, Zod 4, Vitest 5, CSS thuần.

**Spec:** `docs/superpowers/specs/2026-12-25-trang-cau-lac-bo-design.md`

## Global Constraints

- Ghim `prisma`, `@prisma/client`, `@prisma/adapter-mariadb` cùng bản 7.10.1; TypeScript dưới 6.1.
- Bí mật chỉ nằm trong `.env`. Git chỉ có `.env.example` với giá trị giả.
- Giờ lưu UTC, hiển thị và tính ngày theo `Asia/Ho_Chi_Minh`.
- Màu: xanh `#07664f`, đỏ `#b8202f`, vàng `#f5da92`. Chữ giao diện tiếng Việt.
- Trang công khai không truy vấn tên, liên hệ, ghi chú của `Submission`.

## Review Focus

- Hai người bấm gửi cùng lúc, hoặc một người bấm hai lần: chỉ một đăng ký được lưu (Task 3).
- `0912 345 678`, `+84912345678` và `0912.345.678` là cùng một liên hệ (Task 2).
- Sự kiện lúc 07:30 giờ Việt Nam rơi vào ngày hôm trước theo UTC: lịch vẫn đúng ngày (Task 2).
- Tham số URL sai như `?thang=13` hoặc `?thang=abc`: trang vẫn mở với tháng mặc định (Task 2).
- Nhiều hội viên đăng ký chung một wifi: không bị chặn nhầm, giới hạn 20 lần trong 10 phút (Task 3).

## Tasks

### Task 1: Nền dự án và database

**Files:** `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `prisma.config.ts`, `prisma/schema.prisma`, `src/lib/db.ts`, `.env.example`

**Produces:** `db: PrismaClient`; `connectionConfig(url: string)`; model `ClubYear`, `Leader`, `MonthPlan`, `Target`, `Event`, `Post`, `Submission`.

- [ ] `Submission.activeSignupKey` và `Submission.approvedDealRef` là cột nullable `@unique`, để MySQL tự chặn trùng.
- [ ] `connectionConfig` chỉ bật `allowPublicKeyRetrieval` khi host là máy cục bộ.
- [ ] Chạy `prisma migrate dev --name init`, có thư mục migration và client được sinh ra.

### Task 2: Logic thuần

**Files:** `src/lib/dates.ts`, `src/lib/contact.ts`, `src/lib/reports.ts`, `src/lib/params.ts`, `src/lib/youtube.ts`, `src/features/submissions/schema.ts`, và `*.test.ts` cạnh mỗi file.

**Produces:**
- `vnDate(d: Date): string` (`YYYY-MM-DD`), `vnTime(d: Date): string` (`HH:mm`), `fromVn(day: string, time: string): Date`, `monthRange(year, month): { gte: Date; lt: Date }`, `monthGrid(year, month): (number | null)[]`
- `contactKey(raw: string): string | null`
- `buildReports(input): MonthReport[]`
- `parseMonth(raw: unknown, fallback: number): number`, `resolveYear(years: number[], current: number): number`
- `parseSubmission(kind, form): { ok: true; data } | { ok: false; errors }`

- [ ] Viết kiểm thử trước, chạy thấy fail, viết code, chạy thấy pass.

### Task 3: Lưu form

**Files:** `src/features/submissions/service.ts`, `actions.ts`, `SubmissionForm.tsx`, `service.db.test.ts`

**Produces:** `createSubmission(input, ctx: { ipHash: string; now: Date }): Promise<Result>`

- [ ] Kiểm thử với MySQL thật: lưu "Chờ duyệt"; đăng ký trùng; hai yêu cầu song song chỉ lưu một; đăng ký lại sau khi bị từ chối; sự kiện đã qua hoặc đã điểm danh; giới hạn 20 lần trong 10 phút.
- [ ] Form chạy cả khi trình duyệt chưa tải xong JavaScript, giữ nội dung đã nhập khi có lỗi.

### Task 4: Dữ liệu ban đầu

**Files:** `prisma/seed.ts`, `prisma/seed-demo.ts`, `prisma/data/*.ts`

- [ ] `db:seed` chạy lại nhiều lần không nhân đôi và không ghi đè số liệu đã sửa.
- [ ] `db:seed:demo` dừng với lỗi khi `NODE_ENV=production`.

### Task 5: Giao diện 9 trang và 2 trang chi tiết

**Files:** `src/app/layout.tsx`, `src/app/(site)/**`, `src/components/**`, `src/app/globals.css`, `src/lib/queries.ts`

- [ ] Tab và chọn tháng dùng địa chỉ (`?thang=6`, `?xem=nam`), không cần JavaScript.
- [ ] Trang 404 và trang lỗi tiếng Việt.

### Task 6: SEO

**Files:** `src/lib/seo.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/manifest.ts`, `opengraph-image.tsx`

- [ ] Mỗi trang có title, description, canonical, một thẻ `h1`. Sự kiện, bài viết, tổ chức và breadcrumb có JSON-LD, ký tự `<` được mã hoá.

### Task 7: Kiểm tra

- [ ] `typecheck`, `lint`, `test`, `build` đều pass.
- [ ] Mở bản production, xem ở máy tính và điện thoại, gửi thử cả bốn form và đối chiếu trong MySQL.
