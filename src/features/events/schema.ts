import { z } from "zod";
import { fromVn, weekday } from "@/lib/dates";
import { checkbox, day, optionalText, text, time } from "@/lib/form";

export const EVENT_TYPES = ["MEETING", "TRADE", "WORKSHOP", "TRAINING", "MAJOR", "VISIT"] as const;

export const eventSchema = z
  .object({
    title: text(200, "Vui lòng nhập tên chương trình"),
    type: z.enum(EVENT_TYPES, "Vui lòng chọn loại"),
    day,
    start: time,
    end: time,
    place: text(200, "Vui lòng nhập địa điểm"),
    isOnline: checkbox,
    joinUrl: optionalText(500).refine((v) => v === null || (URL.canParse(v) && new URL(v).protocol === "https:"), "Link phải bắt đầu bằng https://"),
    description: optionalText(10_000),
  })
  .refine((v) => v.start < v.end, { path: ["end"], message: "Giờ kết thúc phải sau giờ bắt đầu" })
  .refine((v) => v.type !== "WORKSHOP" || weekday(v.day) === "Thứ Năm", { path: ["day"], message: "Workshop thứ Năm cần chọn ngày thứ Năm" })
  .transform(({ day, start, end, ...rest }) => ({ ...rest, day, startsAt: fromVn(day, start), endsAt: fromVn(day, end) }));

export type EventInput = z.infer<typeof eventSchema>;
