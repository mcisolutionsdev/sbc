export const SITE_NAME = "SBC Đại Việt";

/** Đọc lúc chạy, không phải lúc build, để một bản build dùng được cho nhiều tên miền. */
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
export const absoluteUrl = (path: string) => `${siteUrl()}${path === "/" ? "" : path}`;

export const PAGES = {
  home: {
    path: "/",
    nav: "Trang chủ",
    title: "SBC Đại Việt | Câu lạc bộ doanh nhân, kết nối giao thương",
    description:
      "SBC Đại Việt là câu lạc bộ doanh nhân thuộc cộng đồng SBC Việt Nam: tìm đối tác, chia sẻ kinh nghiệm quản trị, tham gia đào tạo và sự kiện giao thương.",
  },
  about: {
    path: "/gioi-thieu",
    nav: "Giới thiệu",
    title: "Giới thiệu câu lạc bộ",
    description:
      "Tìm hiểu SBC Đại Việt, câu lạc bộ thuộc cộng đồng SBC Việt Nam: ba hoạt động chính, Ban Lãnh đạo và định hướng của năm.",
  },
  trade: {
    path: "/giao-thuong",
    nav: "Giao thương",
    title: "Đăng ký giao thương, tìm đối tác kinh doanh",
    description:
      "Gửi nhu cầu tìm nhà cung cấp, khách hàng, đối tác hoặc báo kết quả giao dịch đã hoàn tất với cộng đồng doanh nhân SBC Đại Việt.",
  },
  calendar: {
    path: "/lich",
    nav: "Lịch",
    title: "Lịch sinh hoạt và giao thương",
    description: "Lịch gặp gỡ hội viên, đào tạo, workshop thứ Năm và sự kiện giao thương 12 tháng của SBC Đại Việt.",
  },
  academy: {
    path: "/dao-tao",
    nav: "Đào tạo",
    title: "Đào tạo và workshop thứ Năm cho doanh nhân",
    description:
      "Lịch đào tạo chuyên đề và workshop tối thứ Năm về bán hàng, tài chính, quản trị và công nghệ dành cho doanh nhân.",
  },
  events: {
    path: "/su-kien",
    nav: "Sự kiện",
    title: "Sự kiện lớn trong năm",
    description: "Các chương trình trọng tâm trong năm của câu lạc bộ doanh nhân SBC Đại Việt. Xem thời gian, địa điểm và đăng ký.",
  },
  media: {
    path: "/truyen-thong",
    nav: "Truyền thông",
    title: "Bản tin và video doanh nhân",
    description: "Bản tin, chia sẻ kinh nghiệm quản trị và video từ cộng đồng doanh nhân SBC Đại Việt.",
  },
  report: {
    path: "/bao-cao",
    nav: "Báo cáo",
    title: "Báo cáo hoạt động và mục tiêu",
    description: "Kết quả giao thương, hội viên, sinh hoạt và truyền thông theo tháng của SBC Đại Việt, cùng mục tiêu cả năm.",
  },
  join: {
    path: "/gia-nhap",
    nav: "Gia nhập",
    title: "Đăng ký hội viên mới",
    description: "Gửi đơn gia nhập câu lạc bộ doanh nhân SBC Đại Việt. Ban Điều hành sẽ liên hệ trao đổi và thông báo kết quả.",
  },
} as const;

export type PageKey = keyof typeof PAGES;
export const NAV: PageKey[] = ["home", "about", "trade", "calendar", "academy", "events", "media", "report"];
