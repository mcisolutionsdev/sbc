import { PageIntro, Panel, Steps } from "@/components/ui";
import { SubmissionForm } from "@/features/submissions/SubmissionForm";
import { pageMetadata } from "@/lib/seo";
import { turnstileConfig } from "@/lib/turnstile";

export const generateMetadata = pageMetadata("join");

export default function JoinPage() {
  return (
    <>
      <PageIntro title="Đăng ký hội viên mới" lead="Gửi thông tin để Ban Điều hành liên hệ và xét duyệt hồ sơ." />
      <div className="split">
        <Panel title="Thông tin của anh chị">
          <SubmissionForm siteKey={turnstileConfig()?.siteKey} kind="JOIN" noteLabel="Lĩnh vực kinh doanh, địa bàn và mong muốn khi tham gia CLB" submitLabel="Gửi đơn gia nhập" />
        </Panel>
        <Steps
          title="Quy trình gia nhập"
          steps={[
            ["Gửi đơn", "Cho biết lĩnh vực kinh doanh và cách liên hệ."],
            ["Trao đổi", "Ban Điều hành liên hệ để tìm hiểu mong muốn của anh chị."],
            ["Nhận kết quả", "CLB thông báo kết quả xét duyệt qua điện thoại hoặc email."],
          ]}
        />
      </div>
    </>
  );
}
