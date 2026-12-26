# Website SBC Đại Việt

Next.js 16, Prisma 7, MySQL 8. Cần Node.js 24 trở lên.

## Chạy trên máy

1. Chép `.env.example` thành `.env` rồi điền `DATABASE_URL`, `SITE_URL`, `IP_HASH_SECRET`.
2. Chạy lần lượt. `db:deploy` tự tạo database nếu tài khoản MySQL có quyền, không thì tạo trước bằng
   `CREATE DATABASE sbc CHARACTER SET utf8mb4;`

```sh
npm install
npm run db:deploy      # tạo bảng
npm run db:seed        # ban lãnh đạo, chủ đề 12 tháng, mục tiêu 2027
npm run db:seed:demo   # tuỳ chọn: sự kiện và bài viết mẫu, chỉ cho máy phát triển
npm run admin:create   # tạo tài khoản quản trị, hỏi tên đăng nhập, email và mật khẩu
npm run dev
```

Trang quản trị ở `/admin`. Quên mật khẩu thì chạy lại `npm run admin:create` với đúng tên đăng nhập đó;
các máy đang đăng nhập sẽ bị đăng xuất.

## Gửi email

- Điền `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` trong `.env` rồi khởi động lại web. Vào
  `/admin/thong-bao/moi`, bấm "Gửi thử tới..." để kiểm tra.
- Email được ghi vào bảng `Email` trước, rồi tiến trình web gửi dần: cứ 20 giây một lượt, mỗi lượt
  tối đa 20 email. Vì vậy web phải chạy liên tục (`npm start` trên máy chủ), không dùng dịch vụ
  chỉ bật khi có người truy cập.
- Ai gửi form trên web cũng nhận email xác nhận, tối đa 5 email mỗi giờ cho một địa chỉ. Nội dung ở
  `src/features/submissions/confirmation.ts`.
- Duyệt hay từ chối đơn nào thì người gửi cũng nhận email kết quả sau 2 phút, nội dung ở
  `src/features/submissions/result-email.ts`. Chuyển về chờ duyệt trong 2 phút đó thì email không gửi.
- `MAIL_CC` nhận bản sao: email gửi cho một người thì cc thẳng, nên người nhận thấy địa chỉ này; thông
  báo gửi cho nhiều hội viên thì chỉ nhận một bản cho mỗi thông báo.
- Máy chủ mail lỗi thì tự thử lại sau 5 phút. Địa chỉ không tồn tại thì ghi lỗi, không thử lại;
  xem ở trang chi tiết của từng thông báo.

## Chặn bot

Điền `TURNSTILE_SITE_KEY` và `TURNSTILE_SECRET_KEY` thì mọi form công khai hiện ô kiểm tra của Cloudflare
và máy chủ kiểm lại trước khi lưu. Tên miền của web phải có trong danh sách của khoá trên Cloudflare. Khi
đã bật, form cần JavaScript. Thiếu một trong hai khoá thì coi như chưa bật.

## Bài viết, ảnh và video

- Viết bài ở `/admin/bai-viet`. Bài đang trên web khi sửa sẽ tự lưu vào `Post.draft`; bấm "Cập nhật
  lên web" thì người xem mới thấy.
- `Post.content` là HTML và trang web hiện thẳng, nên mọi nơi ghi vào cột này phải qua `cleanContent`
  (`src/features/posts/content.ts`).
- Ảnh và video nằm trong `UPLOAD_DIR`, phục vụ ở `/tep/<tên tệp>`. Mỗi ảnh được thu nhỏ, đổi sang
  WebP, bỏ vị trí chụp và có thêm bản cho điện thoại, bản cho Facebook và Zalo. Giới hạn: ảnh 25 MB,
  video 300 MB.

## Đưa lên máy chủ

Máy chủ Ubuntu cần có sẵn Node.js 24, MySQL 8, nginx, certbot và PM2. Tên miền phải trỏ về máy chủ.

```bash
git clone https://github.com/mcisolutionsdev/sbc.git ~/sbc && cd ~/sbc
bash deploy/update.sh                      # tải thư viện và build
bash deploy/setup.sh ten-mien-cua-web 3200 # hỏi mật khẩu, tạo database, chạy web, bật HTTPS
```

- Các lần sau chỉ cần `bash deploy/update.sh`.
- `deploy/setup.sh` tạo database `sbc` và một tài khoản MySQL chỉ có quyền trên database đó. Web không dùng root.
- Ảnh và video nằm ở `~/sbc-data/uploads`.
- Không chạy `db:seed:demo` trên máy chủ thật.
- Dùng proxy khác nginx thì phải tự đặt `X-Real-IP` bằng địa chỉ của khách, nếu không giới hạn 20 lượt gửi
  form trong 10 phút có thể tính chung cho mọi người.
- Thiếu biến môi trường thì web dừng ngay lúc khởi động và báo tên biến.

### Sao lưu

Bật một lần trên máy chủ, sau đó 03:15 mỗi đêm tự chạy và giữ 14 bản gần nhất ở `~/sbc-data/backups`:

```bash
mkdir -p ~/.config/systemd/user && cp ~/sbc/deploy/sbc-backup.* ~/.config/systemd/user/
systemctl --user daemon-reload && systemctl --user enable --now sbc-backup.timer
```

- Sao lưu ngay: `bash ~/sbc/deploy/backup.sh`. Xem lần chạy gần nhất: `journalctl --user -u sbc-backup -n 20`.
- Ổ đĩa còn dưới 5 GB thì không sao lưu, để không làm đầy máy chủ. Lỗi chỉ ghi vào nhật ký, không gửi email.
- Các bản này nằm cùng máy chủ. Muốn phòng khi hỏng cả máy thì chép thêm ra nơi khác.

Khôi phục một ngày (ghi đè dữ liệu hiện tại, nên sao lưu bản hiện tại trước):

```bash
cd ~/sbc-data/backups/2027-01-31
gunzip -c database.sql.gz | sudo mysql --no-defaults sbc
rsync -a uploads/ ~/sbc-data/uploads/
```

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
- `Post.publishedAt` để trống là bản nháp, ở tương lai là đã hẹn giờ đăng.
- Hồ sơ được duyệt trong `src/features/submissions/review.ts`. Duyệt giao dịch thì `approvedDealRef`
  nhận giá trị của `dealRef` để MySQL chặn trùng mã; từ chối đăng ký thì `activeSignupKey` về `null`
  để người đó đăng ký lại được.
- Huỷ sự kiện (`Event.cancelledAt`) khác xoá: trang vẫn còn và ghi "Đã huỷ".
