import { ArrowLink, EventRows, PageIntro, Panel, Steps, Tabs } from "@/components/ui";
import { SubmissionForm } from "@/features/submissions/SubmissionForm";
import { vnDate } from "@/lib/dates";
import { getUpcomingEvents } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";
import { turnstileConfig } from "@/lib/turnstile";

export const generateMetadata = pageMetadata("trade");

export default async function TradePage({ searchParams }: PageProps<"/giao-thuong">) {
  const isResult = (await searchParams).muc === "ket-qua";
  const { path } = PAGES.trade;
  const events = await getUpcomingEvents(4, ["TRADE"]);
  return (
    <>
      <PageIntro
        title="Đăng ký giao thương"
        lead="Đăng ký sự kiện giao thương, gửi nhu cầu tìm đối tác hoặc khai báo giao dịch đã hoàn tất."
        action={<ArrowLink href={PAGES.report.path}>Xem báo cáo</ArrowLink>}
      />
      {events.length > 0 && (
        <Panel title="Sự kiện giao thương sắp tới" action={<ArrowLink href={PAGES.calendar.path}>Xem cả lịch</ArrowLink>} className="spaced">
          <EventRows events={events} />
        </Panel>
      )}
      <Tabs
        label="Loại đăng ký"
        items={[
          { href: path, text: "Tìm đối tác", active: !isResult },
          { href: `${path}?muc=ket-qua`, text: "Báo kết quả giao thương", active: isResult },
        ]}
      />
      <div className="split">
        <Panel title={isResult ? "Kết quả giao dịch" : "Nhu cầu kết nối"}>
          {isResult ? (
            <SubmissionForm siteKey={turnstileConfig()?.siteKey} key="trade" kind="TRADE" today={vnDate(new Date())} noteLabel="Nội dung giao dịch" submitLabel="Gửi thông tin" />
          ) : (
            <SubmissionForm siteKey={turnstileConfig()?.siteKey} key="need" kind="NEED" noteLabel="Anh chị muốn gặp ai? Cần sản phẩm hoặc dịch vụ gì?" submitLabel="Gửi thông tin" />
          )}
        </Panel>
        <Steps
          title="CLB hỗ trợ thế nào?"
          steps={[
            ["Tiếp nhận", "Ban Điều hành xem nội dung và liên hệ người gửi."],
            ["Kết nối", "CLB giới thiệu đối tác phù hợp khi có sự đồng ý."],
            ["Ghi nhận", "Chỉ cộng giá trị giao dịch sau khi kiểm tra xác nhận của hai bên."],
          ]}
        />
      </div>
    </>
  );
}
