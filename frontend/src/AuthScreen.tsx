import foxLogo from './assets/fox-logo.png';
import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ShieldCheck, X } from "lucide-react";
import { Spinner } from "./Loading";
import { api } from "./api";
import type { Session } from "./types";

export default function AuthScreen({
  register,
  notice,
  error,
  onClearError,
  onSuccess,
  onError,
}: {
  register: boolean;
  notice?: string;
  error: string;
  onClearError: () => void;
  onSuccess: (s: Session) => void;
  onError: (e: unknown) => void;
}) {
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const result = await api<Session>(
        register ? "/auth/register" : "/auth/login",
        null,
        {
          method: "POST",
          body: JSON.stringify(
            register
              ? {
                  fullName: data.fullName,
                  username: data.username,
                  email: data.email,
                  password: data.password,
                }
              : { login: data.login, password: data.password },
          ),
        },
      );
      onSuccess(result);
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="auth-screen">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/">
          <img
            className="brand-mark"
            src={foxLogo}
            alt=""
            width="40"
            height="40"
          />
          <span>
            <b>FoxClass</b>
            <small>STUDENT SPACE</small>
          </span>
        </Link>
        {notice && <p role="status">{notice}</p>}
        <div className="auth-intro">
          <div className="eyebrow">FoxClass · QUẢN LÝ SINH VIÊN</div>
          <h1>{register ? "Tạo tài khoản BCS" : "Chào mừng trở lại"}</h1>
          <p>
            {register
              ? "Đăng ký để bắt đầu quản lý lớp học của bạn."
              : "Đăng nhập để tiếp tục công việc của bạn."}
          </p>
        </div>
        {error && (
          <div className="toast auth-error">
            <X size={16} />
            <span>{error}</span>
            <button onClick={onClearError} aria-label="Đóng">
              <X size={14} />
            </button>
          </div>
        )}
        <form className="auth-form" onSubmit={submit}>
          {register && (
            <>
              <label>
                Họ tên
                <input
                  name="fullName"
                  required
                  minLength={1}
                  maxLength={160}
                  autoComplete="name"
                  placeholder="Nguyễn Văn A"
                />
              </label>
              <label>
                Username
                <input
                  name="username"
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[A-Za-z0-9._-]+"
                  placeholder="vd: nguyenvana"
                />
              </label>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="ban@example.com"
                />
              </label>
              <p className="inline-hint">
                Username chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.
              </p>
            </>
          )}
          {!register && (
            <label>
              Email hoặc username
              <input
                name="login"
                required
                autoComplete="username"
                placeholder="ban@example.com"
              />
            </label>
          )}
          <label>
            Mật khẩu
            <input
              name="password"
              type="password"
              required
              minLength={register ? 10 : 1}
              autoComplete={register ? "new-password" : "current-password"}
              placeholder={register ? "Ít nhất 10 ký tự" : "Nhập mật khẩu"}
            />
          </label>
          {register && (
            <div className="policy-consent">
              <input
                id="policy-consent"
                name="policyConsent"
                type="checkbox"
                required
              />
              <label htmlFor="policy-consent">Tôi đã đọc và đồng ý với</label>
              <span>
                <Link to="/terms" target="_blank" rel="noreferrer">
                  Điều Khoản Dịch Vụ
                </Link>{" "}
                và{" "}
                <Link to="/privacy" target="_blank" rel="noreferrer">
                  Chính Sách Bảo Mật
                </Link>
                .
              </span>
            </div>
          )}
          {!register && <Link to="/forgot-password">Quên mật khẩu?</Link>}
          <button className="button primary auth-submit" disabled={loading}>
            {loading && <Spinner />}
            {loading ? "Đang xử lý…" : register ? "Tạo tài khoản" : "Đăng nhập"}
          </button>
        </form>
        <div className="auth-toggle">
          {register ? "Đã có tài khoản?" : "Bạn là BCS mới?"}{" "}
          <Link to={register ? "/login" : "/register"} onClick={onClearError}>
            {register ? "Đăng nhập" : "Tạo tài khoản"}
          </Link>
        </div>
        <div className="auth-foot">
          <ShieldCheck size={15} /> Dữ liệu lớp học được bảo vệ an toàn
        </div>
        <nav className="auth-legal-links" aria-label="Chính sách">
          <Link to="/terms">Điều khoản dịch vụ</Link>
          <Link to="/privacy">Chính sách bảo mật</Link>
        </nav>
      </section>
      <div className="auth-side">
        <div className="side-orb orb-one" />
        <div className="side-orb orb-two" />
        <div className="side-content">
          <BookOpen size={56} strokeWidth={1.4} aria-hidden="true" />
          <h2>
            Mọi thông tin lớp học,
            <br />
            <em>gọn trong một nơi.</em>
          </h2>
          <p>
            Quản lý danh sách sinh viên, cộng tác cùng ban cán sự và xử lý dữ
            liệu dễ dàng hơn.
          </p>
        </div>
      </div>
    </main>
  );
}
