import { Check, Input, Select, Textarea } from "@/components/admin/ActionForm";
import type { Event } from "@/generated/prisma/client";
import { EVENT_TYPES } from "@/features/events/schema";
import { REMINDER_OPTIONS } from "@/features/notifications/service";
import { vnDate, vnTime } from "@/lib/dates";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";

export function EventFields({ event }: { event?: Event }) {
  return (
    <div className="fields">
      <Input name="title" label="Tên chương trình" defaultValue={event?.title} wide />
      <Select name="type" label="Loại" defaultValue={event?.type ?? "TRADE"} options={EVENT_TYPES.map((value) => ({ value, label: EVENT_TYPE_LABEL[value] }))} />
      <Input name="day" label="Ngày" type="date" defaultValue={event && vnDate(event.startsAt)} />
      <Input name="start" label="Bắt đầu (giờ Việt Nam)" type="time" defaultValue={event ? vnTime(event.startsAt) : "08:00"} />
      <Input name="end" label="Kết thúc" type="time" defaultValue={event ? vnTime(event.endsAt) : "11:00"} />
      <Input name="place" label="Địa điểm" defaultValue={event?.place} hint="Sự kiện trực tuyến thì ghi tên nền tảng, ví dụ Zoom." wide />
      <div className="wide">
        <Check name="isOnline" label="Tổ chức trực tuyến" defaultChecked={event?.isOnline} />
      </div>
      <Input name="joinUrl" label="Link phòng họp" type="url" maxLength={500} defaultValue={event?.joinUrl} hint="Chỉ gửi trong email cho người đã đăng ký, không hiện trên web." placeholder="https://" optional wide />
      <Textarea name="description" label="Giới thiệu chương trình" defaultValue={event?.description} rows={7} maxLength={10_000} hint="Hiện trên trang sự kiện. Cách một dòng trống để sang đoạn mới." optional wide />
    </div>
  );
}

export function ScheduleFields({ announceDefault, remindDefault }: { announceDefault: "now" | "none"; remindDefault: boolean }) {
  return (
    <>
      <fieldset>
        <legend>Báo sự kiện cho toàn bộ hội viên</legend>
        <Check type="radio" name="announce" value="now" label="Gửi email ngay" defaultChecked={announceDefault === "now"} />
        <Check type="radio" name="announce" value="later" label="Hẹn giờ gửi" />
        <div className="if-later">
          <Input name="announceAt" label="Gửi lúc (giờ Việt Nam)" type="datetime-local" optional />
        </div>
        <Check type="radio" name="announce" value="none" label="Không gửi" defaultChecked={announceDefault === "none"} />
      </fieldset>
      <fieldset>
        <legend>Nhắc lịch người đã đăng ký</legend>
        {REMINDER_OPTIONS.map((o) => (
          <Check key={o.minutes} name="reminder" value={String(o.minutes)} label={o.label} defaultChecked={remindDefault && o.minutes === 1440} />
        ))}
      </fieldset>
    </>
  );
}
