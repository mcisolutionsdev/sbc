# Thiết kế: trang câu lạc bộ SBC Đại Việt (sbc#1)

Trạng thái: đã duyệt ngày 2026-12-25.

## Mục đích

Website thật cho SBC Đại Việt, giống bản demo `SBC_Dai_Viet_Demo.html`, để doanh
nhân tìm thấy CLB trên Google, tìm hiểu, gia nhập và gửi nhu cầu giao thương.

## Phạm vi

**Làm trong task này**

- 9 trang công khai: `/`, `/gioi-thieu`, `/giao-thuong`, `/lich`, `/dao-tao`,
  `/su-kien`, `/truyen-thong`, `/bao-cao`, `/gia-nhap`.
- Trang riêng cho từng sự kiện (`/su-kien/[slug]`) và bài viết
  (`/truyen-thong/[slug]`).
- Bốn form lưu vào MySQL ở trạng thái "Chờ duyệt": gia nhập, tìm đối tác, báo kết
  quả giao thương, đăng ký sự kiện.
- SEO: metadata và ảnh chia sẻ từng trang, canonical, sitemap, robots, JSON-LD cho
  tổ chức, sự kiện, bài viết và breadcrumb.

**Để lại cho task khác**

- Admin, đặt lịch thông báo: sbc#2.
- Email xác nhận đăng ký: sbc#3.
- Trình soạn bài viết: sbc#4.

**Không được xảy ra**

- Dữ liệu mẫu của demo xuất hiện trên web thật như số liệu thật.
- Mật khẩu hoặc chuỗi kết nối nằm trong git.
- Thông tin liên hệ của người đăng ký lộ ra trang công khai.

## Giao diện

Giữ màu xanh `#07664f`, đỏ `#b8202f`, vàng `#f5da92`, logo, tranh nền chùa và bố cục
của demo. Chỉnh lại khoảng cách, cỡ chữ và bản điện thoại. Font Inter có bộ chữ tiếng
Việt, tự phục vụ từ máy chủ.

## Dữ liệu

- Năm hoạt động lấy từ dữ liệu, không ghi cứng 2027. Giờ hiển thị theo Việt Nam.
- `seed` (mọi môi trường): ban lãnh đạo, chủ đề 12 tháng, mục tiêu 2027 ghi rõ "dự thảo".
- `seed:demo` (chỉ máy dev, từ chối chạy khi `NODE_ENV=production`): sự kiện, bài
  viết, yêu cầu mẫu.
- Phần chưa có dữ liệu hiện "Chưa có thông tin được công bố".
- Báo cáo chỉ cộng giao dịch đã duyệt. Hai bản ghi đã duyệt không được trùng mã giao dịch.

## Quy tắc form (theo demo)

- Bắt buộc: họ tên, doanh nghiệp, số điện thoại hoặc email hợp lệ, đồng ý xử lý thông tin.
- Mỗi trường tối đa 600 ký tự. Giá trị giao dịch là số nguyên dương, đơn vị triệu đồng.
- Không nhận đăng ký sự kiện đã diễn ra hoặc đã điểm danh.
- Một liên hệ chỉ đăng ký một lần cho mỗi sự kiện, trừ khi lần trước bị từ chối.
- Kiểm tra ở máy chủ. Có bẫy bot và giới hạn số lần gửi.

## Các cách đã cân nhắc

1. **Một dự án Next.js, dựng trang từ máy chủ, Prisma đọc MySQL trực tiếp (đã chọn).**
   Tốt cho SEO, ít phần phải vận hành.
2. Tách máy chủ API riêng: thêm việc vận hành mà chưa có lợi ích.
3. Bê nguyên demo vào Next.js: nhanh hơn nhưng hỏng SEO.

## Người làm tự quyết

Cấu trúc thư mục, cách chia component, thư viện kiểm thử, chi tiết khoảng cách và
hiệu ứng.
