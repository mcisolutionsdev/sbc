import "dotenv/config";
import type { EventType } from "../src/generated/prisma/enums";
import { fromVn } from "../src/lib/dates";
import { getDb } from "../src/lib/db";
import { slugify } from "../src/lib/slug";
import { plans } from "./data/club-2027";

const siteHost = new URL(process.env.SITE_URL ?? "http://localhost:3000").hostname;
if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(siteHost)) {
  console.error("Dừng: dữ liệu mẫu chỉ dùng trên máy phát triển, không được đưa lên web thật.");
  process.exit(1);
}

const db = getDb();
const pad = (n: number) => String(n).padStart(2, "0");
const DEMO_HASH = "demo".padEnd(64, "0");

const workshops = ["Thiết lập mục tiêu quý", "Bán hàng bằng câu chuyện", "Xây thói quen cho đội ngũ", "Quản trị dòng tiền", "Lựa chọn nhà cung cấp", "AI cho người điều hành", "Chăm sóc khách hàng", "AI và trải nghiệm khách hàng", "Xây mạng lưới đối tác", "Quản trị tăng trưởng", "Văn hóa doanh nghiệp", "Tổng kết hiệu quả đầu tư"];
const trainings = ["Kỹ năng đàm phán", "Đọc báo cáo tài chính", "Tự động hóa quy trình bán hàng", "Lập kế hoạch marketing", "Quản lý đội nhóm", "Lập ngân sách 2028"];
const majors = ["Ngày hội sức khỏe doanh nhân", "Diễn đàn trí tuệ doanh nhân", "Kết nối giao thương liên CLB", "Đại Việt nhìn lại 2027"];

async function addEvent(type: EventType, day: string, start: string, end: string, place: string, title: string, attendeeCount: number | null, guestCount: number) {
  const slug = `${slugify(title)}-${day}`;
  await db.event.upsert({
    where: { slug },
    update: {},
    create: {
      slug, title, type, place, attendeeCount,
      isOnline: place === "Trực tuyến",
      startsAt: fromVn(day, start),
      endsAt: fromVn(day, end),
      guestCount: attendeeCount === null ? null : guestCount,
      description: "Đây là sự kiện mẫu dùng để xem thử giao diện.",
    },
  });
}

for (let m = 1; m <= 12; m++) {
  const date = (d: number) => `2027-${pad(m)}-${pad(d)}`;
  const topic = plans[m - 1]![0];
  // Thứ Ba đầu tiên của tháng.
  const tue = 1 + ((9 - new Date(Date.UTC(2027, m - 1, 1)).getUTCDay()) % 7);
  await addEvent("MEETING", date(tue), "07:30", "09:00", "Hà Nội", `Gặp gỡ hội viên • ${topic}`, m <= 6 ? 17 + m : null, 3);
  await addEvent("WORKSHOP", date(tue + 9), "19:30", "21:30", "Trực tuyến", workshops[m - 1]!, m < 6 ? 15 + m : null, 2);
  if (m % 2 === 0) await addEvent("TRAINING", date(tue + 14), "08:30", "11:00", "Cầu Giấy, Hà Nội", trainings[m / 2 - 1]!, m < 6 ? 20 : null, 4);
  if (m % 3 === 0) await addEvent("MAJOR", date(tue + 18), "08:00", "12:00", "Hà Nội", majors[m / 3 - 1]!, m < 6 ? 35 : null, 7);
}

const samples: [string, string][] = [
  ["Góc doanh nghiệp • Kết nối đối tác", "Tìm hiểu hoạt động của các doanh nghiệp trong cộng đồng."],
  ["Bài học từ cuộc hẹn 1-1", "Ba câu hỏi giúp hai bên hiểu nhau hơn trước khi hợp tác."],
];
for (let m = 1; m <= 5; m++) {
  const rows: [string, string][] = [[`Bản tin tháng ${m} • ${plans[m - 1]![0]}`, "Những cuộc hẹn và chủ đề đáng chú ý trong tháng."], ...samples];
  for (const [j, [title, excerpt]] of rows.entries()) {
    // Lùi về năm 2026 để bài mẫu đã "đăng" khi xem thử.
    const day = `2026-${pad(m + 6)}-${pad(j + 1)}`;
    const slug = `${slugify(title)}-${day}`;
    await db.post.upsert({
      where: { slug },
      update: {},
      create: {
        slug, title, excerpt,
        content: `<p>${excerpt}</p><p>Đây là bài viết mẫu dùng để xem thử giao diện. Nội dung thật sẽ được Ban Điều hành cập nhật.</p>`,
        youtubeUrl: null,
        publishedAt: fromVn(day, "08:00"),
      },
    });
  }
}

if ((await db.submission.count({ where: { ipHash: DEMO_HASH } })) === 0) {
  const person = { name: "Hội viên mẫu", company: "Công ty mẫu", email: "demo@example.org", ipHash: DEMO_HASH, status: "APPROVED" as const };
  for (let m = 1; m <= 6; m++) {
    await db.monthPlan.updateMany({ where: { year: 2027, month: m, members: null }, data: { members: 22 + m } });
    for (let j = 0; j < 3; j++) {
      const ref = `MAU-${m}${j}`;
      await db.submission.create({
        data: {
          ...person, kind: "TRADE", note: "Giao dịch minh họa", partner: "Đối tác mẫu", dealRef: ref, approvedDealRef: ref,
          dealValue: 60 + m * 12 + j * 5, dealDate: new Date(`2027-${pad(m)}-${pad(j + 1)}T00:00:00Z`),
        },
      });
    }
  }
}
await db.$disconnect();
console.log("Đã thêm dữ liệu mẫu cho máy phát triển.");
