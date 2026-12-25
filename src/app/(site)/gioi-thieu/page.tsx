import Link from "next/link";
import { Icon } from "@/components/Icon";
import { ArrowLink, Empty, Hero, Panel } from "@/components/ui";
import { clubContact } from "@/lib/club-contact";
import { getClub } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("about");

const PILLARS = [
  ["01", "Giao thương", "Tìm nhà cung cấp, khách hàng hoặc đối tác."],
  ["02", "Học tập", "Đăng ký lớp đào tạo và workshop tối thứ Năm."],
  ["03", "Đồng hành", "Gặp gỡ qua các kỳ sinh hoạt và sự kiện lớn."],
];

export default async function AboutPage() {
  const { year, leaders, targetSummary, isDraft } = await getClub();
  const contact = clubContact();
  const role = leaders.find((l) => l.name === contact?.name)?.role;
  return (
    <>
      <Hero
        short
        title="SBC Việt Nam"
        lead="Vì Việt Nam thịnh vượng. Cộng đồng doanh nhân cùng học hỏi, rèn luyện và xây dựng quan hệ hợp tác trên nền tảng uy tín và chính trực."
        actions={<Link className="btn btn-gold btn-large" href={PAGES.join.path}>Gia nhập Đại Việt <Icon name="arrow" /></Link>}
      />
      <div className="split">
        <Panel title="SBC Đại Việt">
          <div className="prose">
            <p>Đại Việt là câu lạc bộ thuộc cộng đồng SBC Việt Nam. Tại đây, doanh nhân có thể giới thiệu sản phẩm, gửi nhu cầu kết nối, tham gia đào tạo và tìm hiểu doanh nghiệp của nhau.</p>
          </div>
          <ul className="rows">
            {PILLARS.map(([no, title, text]) => (
              <li key={no} className="item">
                <span className="icon" aria-hidden="true">{no}</span>
                <div><b>{title}</b><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={`Ban Lãnh đạo năm ${year}`}>
          {leaders.length === 0 ? <Empty /> : (
            <ul className="rows">
              {leaders.map((l) => (
                <li key={l.id} className="item">
                  <span className="avatar"><Icon name="people" /></span>
                  <div><b>{l.name}</b><small>{l.role}</small></div>
                </li>
              ))}
            </ul>
          )}
          {targetSummary && <p className="hint">{isDraft ? "Dự thảo mục tiêu" : "Mục tiêu"} {year}: {targetSummary}.</p>}
          <ArrowLink href={`${PAGES.report.path}?xem=muc-tieu`}>Xem các mục tiêu</ArrowLink>
        </Panel>
      </div>
      {contact && (
        <Panel title="Liên hệ câu lạc bộ">
          <ul className="contact">
            <li className="item">
              <span className="avatar"><Icon name="people" /></span>
              <div><b>{contact.name}</b>{role && <small>{role} câu lạc bộ</small>}</div>
            </li>
            {contact.phone && (
              <li className="item">
                <span className="avatar"><Icon name="phone" /></span>
                <div><small>Điện thoại</small><a className="item-title" href={contact.phone.href}>{contact.phone.label}</a></div>
              </li>
            )}
            {contact.email && (
              <li className="item">
                <span className="avatar"><Icon name="mail" /></span>
                <div><small>Email</small><a className="item-title" href={`mailto:${contact.email}`}>{contact.email}</a></div>
              </li>
            )}
          </ul>
        </Panel>
      )}
    </>
  );
}
