import { Check, Input, Textarea } from "@/components/admin/ActionForm";
import type { Member } from "@/generated/prisma/client";

export const MemberFields = ({ member }: { member?: Member }) => (
  <div className="fields">
    <Input name="name" label="Họ và tên" defaultValue={member?.name} />
    <Input name="company" label="Doanh nghiệp" defaultValue={member?.company} optional />
    <Input name="email" label="Email" type="email" maxLength={191} defaultValue={member?.email} hint="Cần có để nhận thông báo." optional />
    <Input name="phone" label="Số điện thoại" type="tel" maxLength={30} defaultValue={member?.phone} optional />
    <Textarea name="note" label="Ghi chú nội bộ" defaultValue={member?.note} rows={2} maxLength={600} optional wide />
    <div className="wide">
      <Check name="active" label="Đang sinh hoạt và nhận thông báo" defaultChecked={member?.active ?? true} />
    </div>
  </div>
);
