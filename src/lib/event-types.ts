import type { EventType } from "@/generated/prisma/enums";

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  MEETING: "Sinh hoạt",
  TRAINING: "Đào tạo",
  WORKSHOP: "Workshop thứ Năm",
  MAJOR: "Sự kiện lớn",
  VISIT: "Thăm doanh nghiệp",
  TRADE: "Giao thương",
};
