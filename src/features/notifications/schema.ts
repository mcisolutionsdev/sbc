import { z } from "zod";
import { text, vnDateTime } from "@/lib/form";

const blankToNull = (v: unknown) => (typeof v !== "string" || v === "" ? null : v);

export const notificationSchema = z
  .object({
    subject: text(200, "Vui lòng nhập tiêu đề"),
    message: text(5000, "Vui lòng nhập nội dung"),
    audience: z.enum(["MEMBERS", "REGISTRANTS"], "Vui lòng chọn người nhận"),
    eventId: z.preprocess(blankToNull, z.string().regex(/^[1-9]\d{0,8}$/, "Sự kiện chưa đúng").transform(Number).nullable()),
    when: z.enum(["now", "later"], "Vui lòng chọn giờ gửi"),
    sendAt: z.preprocess(blankToNull, vnDateTime.nullable()),
  })
  .refine((v) => v.audience === "MEMBERS" || v.eventId !== null, { path: ["eventId"], message: "Vui lòng chọn sự kiện" })
  .refine((v) => v.when === "now" || v.sendAt !== null, { path: ["sendAt"], message: "Vui lòng chọn ngày giờ gửi" });
