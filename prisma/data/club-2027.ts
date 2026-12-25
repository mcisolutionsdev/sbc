/** Nội dung chính thức của năm 2027, lấy từ bản demo đã duyệt. Mục tiêu còn là dự thảo. */
export const club = {
  year: 2027,
  isDraft: true,
  targetSummary: "35–40 hội viên, 6 buổi đào tạo và 5 tỷ đồng giao thương",
  tradeTarget: 5000,
};

export const leaders = [
  { name: "Lê Văn Tiệp", role: "Chủ tịch" },
  { name: "Tạ Thị Thu Trang", role: "Phó Chủ tịch" },
  { name: "Nguyễn Thị Nhung", role: "Phó Chủ tịch" },
];

export const plans: [topic: string, text: string][] = [
  ["Uy tín", "Sức mạnh của lời cam kết"],
  ["Chính trực", "Kết nối đầu xuân"],
  ["Rèn thân", "Doanh nhân khỏe, doanh nghiệp mạnh"],
  ["Dưỡng tâm", "Kiến tạo nội lực, làm chủ tài chính"],
  ["Trách nhiệm", "Kết nối chuỗi cung ứng"],
  ["Khai trí", "Khai trí để bứt phá"],
  ["Tận tâm", "Tận tâm với khách hàng"],
  ["Tử tế", "Công nghệ vì con người"],
  ["Hợp tác", "Hợp tác để cùng thắng"],
  ["Thịnh vượng", "Kiến tạo doanh nghiệp thịnh vượng"],
  ["Trở về", "Hành trình ngày trở về"],
  ["5H và cống hiến", "Dấu ấn cống hiến"],
];

type Row = [label: string, unit: string, q1: number, q2: number, q3: number, q4: number, total: number, isPercent?: true];
export const targets: Row[] = [
  ["Hội viên cuối kỳ", "người", 28, 32, 35, 38, 38],
  ["Tham dự bình quân", "người/buổi", 20, 25, 30, 35, 35],
  ["Khách mời bình quân", "người/buổi", 3, 3, 3, 3, 3],
  ["Lượt khách mời", "lượt", 30, 36, 36, 36, 138],
  ["Hội viên mới", "người", 3, 4, 4, 4, 15],
  ["Quan hệ mới có chất lượng", "mỗi người", 1, 2, 1, 2, 6],
  ["Gặp gỡ 1-1", "cuộc", 20, 30, 30, 40, 120],
  ["Cơ hội kinh doanh", "cơ hội", 20, 25, 25, 30, 100],
  ["Giá trị giao thương", "triệu đồng", 800, 1200, 1300, 1700, 5000],
  ["Đào tạo", "buổi", 1, 2, 1, 2, 6],
  ["Sự kiện trọng tâm", "sự kiện", 1, 1, 1, 1, 4],
  ["Thăm doanh nghiệp", "chuyến", 1, 1, 1, 1, 4],
  ["Truyền thông", "bài", 12, 12, 12, 12, 48],
  ["Trong đó giới thiệu doanh nghiệp", "bài hoặc video", 3, 3, 3, 3, 12],
  ["Tỷ lệ tái sinh hoạt", "% đến hạn", 0.7, 0.7, 0.7, 0.7, 0.7, true],
  ["Tỷ lệ hài lòng", "% phản hồi", 0.7, 0.75, 0.8, 0.8, 0.8, true],
];
