import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { clubContact } from "@/lib/club-contact";
import { getClub } from "@/lib/queries";
import { organizationLd } from "@/lib/seo";
import { PAGES, type PageKey } from "@/lib/site";

const FOOTER: { title: string; keys: PageKey[] }[] = [
  { title: "Câu lạc bộ", keys: ["about", "events", "media", "report"] },
  { title: "Tham gia", keys: ["join", "trade", "calendar", "academy"] },
];

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { year, leaders } = await getClub();
  const contact = clubContact();
  const role = leaders.find((l) => l.name === contact?.name)?.role;
  return (
    <>
      <a href="#noi-dung" className="skip">Tới nội dung chính</a>
      <div className="line">
        <div className="wrap between">
          <b>
            SBC VIỆT NAM <span aria-hidden="true">/</span> VÌ VIỆT NAM THỊNH VƯỢNG
          </b>
          <span>Đại Việt {year}</span>
        </div>
      </div>
      <Header />
      <main id="noi-dung" className="wrap">{children}</main>
      <footer className="footer">
        <div className="wrap">
          <div>
            <Link href="/" className="brand" aria-label="SBC Đại Việt, về trang chủ">
              <Image src="/logo.png" alt="" width={65} height={30} />
              <span>ĐẠI VIỆT</span>
            </Link>
            <p>Câu lạc bộ doanh nhân thuộc cộng đồng SBC Việt Nam. Cùng học hỏi, rèn luyện và xây dựng quan hệ hợp tác.</p>
          </div>
          {FOOTER.map(({ title, keys }) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {keys.map((key) => (
                  <li key={key}>
                    <Link href={PAGES[key].path}>{PAGES[key].nav}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {contact && (
            <address aria-label="Liên hệ">
              <h2>Liên hệ</h2>
              <ul>
                <li><b>{contact.name}</b>{role && <small>{role} câu lạc bộ</small>}</li>
                {contact.phone && <li><a href={contact.phone.href}>{contact.phone.label}</a></li>}
                {contact.email && <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>}
              </ul>
            </address>
          )}
          <p className="copyright">© SBC Đại Việt</p>
        </div>
      </footer>
      <JsonLd data={organizationLd()} />
    </>
  );
}
