import { useEffect } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight, CalendarDays, FileText, Mail, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import foxLogo from "./assets/fox-logo.png";
import { contactEmail, legalDocuments, legalUpdated, type LegalPageKind } from "./legalContent";
import "./legal.css";

const pages = [
  { kind: "terms", path: "/terms", label: "Điều khoản", Icon: FileText },
  { kind: "privacy", path: "/privacy", label: "Chính sách bảo mật", Icon: ShieldCheck },
] as const;

export default function LegalPage({
  page,
  isSignedIn,
}: {
  page: LegalPageKind;
  isSignedIn: boolean;
}) {
  const documentContent = legalDocuments[page];
  const DocumentIcon = page === "terms" ? FileText : ShieldCheck;
  const otherPage = page === "terms" ? pages[1] : pages[0];
  const home = isSignedIn ? "/" : "/login";

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const section = hash && document.getElementById(hash);
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [page]);

  return (
    <main className="legal-screen" id="dau-trang">
      <div className="legal-container">
        <header className="legal-header">
          <Link className="legal-brand" to={home} aria-label="FoxClass — về ứng dụng">
            <img src={foxLogo} alt="" width="36" height="36" />
            <span>FoxClass</span>
          </Link>
          <Link className="legal-back" to={home}>
            <ArrowLeft size={16} aria-hidden="true" />
            {isSignedIn ? "Về ứng dụng" : "Về đăng nhập"}
          </Link>
        </header>

        <div className="legal-hero">
          <nav className="legal-tabs" aria-label="Tài liệu FoxClass">
            {pages.map(({ kind, path, label, Icon }) => (
              <Link key={kind} to={path} aria-current={page === kind ? "page" : undefined}>
                <Icon size={17} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <div className="legal-hero-copy">
            <h1>{documentContent.title}</h1>
            <p>{documentContent.description}</p>
            <div className="legal-updated">
              <CalendarDays size={16} aria-hidden="true" />
              <span>Cập nhật <time dateTime={legalUpdated.date}>{legalUpdated.label}</time></span>
            </div>
          </div>
          <div className="legal-hero-art" aria-hidden="true">
            <div className="legal-orbit" />
            <div className="legal-document-icon"><DocumentIcon strokeWidth={1.25} /></div>
          </div>
        </div>

        <div className="legal-layout">
          <aside className="legal-sidebar">
            <nav className="legal-index" aria-labelledby="legal-index-title">
              <h2 id="legal-index-title">Mục lục</h2>
              <ul>
                {documentContent.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
                <li><a href="#lien-he">Liên hệ</a></li>
              </ul>
            </nav>
            <Link className="legal-related" to={otherPage.path}>
              {legalDocuments[otherPage.kind].title}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </aside>

          <article className="legal-content" aria-label={documentContent.title}>
            {documentContent.sections.map((section) => (
              <section key={section.id} id={section.id} className="legal-section">
                <h2>{section.title}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {section.items && (
                  <dl className="legal-details">
                    {section.items.map((item) => (
                      <div key={item.label}>
                        <dt>{item.label}</dt>
                        <dd>{item.description}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {section.source && (
                  <p className="legal-source"><a href={section.source.url}>{section.source.label}</a></p>
                )}
              </section>
            ))}
            <section className="legal-contact" id="lien-he">
              <div className="legal-contact-icon"><Mail size={23} aria-hidden="true" /></div>
              <div>
                <h2>Liên hệ FoxClass</h2>
                <p>{page === "terms"
                  ? "Gửi câu hỏi về điều khoản hoặc báo sự cố cho người vận hành."
                  : "Gửi yêu cầu về dữ liệu cá nhân hoặc báo sự cố bảo mật."}</p>
                <a href={`mailto:${contactEmail}`}>
                  {contactEmail} <ArrowDownRight size={17} aria-hidden="true" />
                </a>
              </div>
            </section>
          </article>
        </div>

        <footer className="legal-footer">
          <span>© 2026 FoxClass</span>
          <div>
            <a href="#dau-trang">Về đầu trang</a>
            {!isSignedIn && <Link to="/register">Tạo tài khoản</Link>}
          </div>
        </footer>
      </div>
    </main>
  );
}
