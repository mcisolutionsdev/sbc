# Website SBC Đại Việt

Next.js 16, Prisma 7, MySQL 8. Cần Node.js 24 trở lên.

## Chạy trên máy

1. Tạo database trống trong MySQL: `CREATE DATABASE sbc CHARACTER SET utf8mb4;`
2. Chép `.env.example` thành `.env` rồi điền `DATABASE_URL`, `SITE_URL`, `IP_HASH_SECRET`.
3. Chạy lần lượt:

```sh
npm install
npm run db:deploy      # tạo bảng
npm run db:seed        # ban lãnh đạo, chủ đề 12 tháng, mục tiêu 2027
npm run db:seed:demo   # tuỳ chọn: sự kiện và bài viết mẫu, chỉ cho máy phát triển
npm run dev
```

## Đưa lên máy chủ

- Đặt `NODE_ENV=production` và `SITE_URL` là tên miền thật. Không chạy `db:seed:demo`.
- `npm ci && npm run db:deploy && npm run db:seed && npm run build && npm start`
- Proxy phía trước (ví dụ nginx) phải tự đặt `X-Real-IP` bằng địa chỉ của khách. Thiếu nó, giới hạn
  20 lượt gửi form trong 10 phút có thể tính chung cho mọi người.
- Thiếu biến môi trường thì máy chủ dừng ngay lúc khởi động và báo tên biến.

## Kiểm tra

```sh
npm run typecheck
npm run lint
npm test
npm run test:db   # cần TEST_DATABASE_URL, tên database phải kết thúc bằng _test vì bộ này xoá dữ liệu
```

## Quy ước dữ liệu

- Giờ lưu theo UTC, hiển thị theo giờ Việt Nam.
- `Event.attendeeCount` có giá trị nghĩa là đã điểm danh và đóng đăng ký.
- `Post.publishedAt` để trống là bản nháp.
- Khi duyệt giao dịch, điền `Submission.approvedDealRef` bằng `dealRef` để MySQL chặn trùng mã.
- Khi từ chối đăng ký sự kiện, đặt `Submission.activeSignupKey` thành `null` để người đó đăng ký lại được.
