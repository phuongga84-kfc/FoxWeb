import { useState } from "react";
import { BadgeCheck, Mail, ShieldCheck, UserRound } from "lucide-react";
import { api } from "./api";
import { CodeInput, post, useSubmission, values } from "./AccountSecurity";
import type { Session, User } from "./types";
export default function AccountSettings({
  session,
  token,
  onUpdated,
  onSignOut,
}: {
  session: Session;
  token: string;
  onUpdated: (user: User) => void;
  onSignOut: (message: string) => void;
}) {
  const u = session.user;
  const name = u.fullName || u.username;
  const [pending, setPending] = useState("");
  const [notice, toast] = useState("");
  const [changeForm, showChange] = useState(false);
  const profile = useSubmission(),
    password = useSubmission(),
    confirmation = useSubmission(),
    replacement = useSubmission();
  function signInAgain(text: string) {
    onSignOut(text);
  }

  return (
    <div className="profile-page">
      <header className="profile-hero">
        <div className="profile-avatar" aria-hidden>
          {name
            .trim()
            .split(/\s+/)
            .slice(-2)
            .map((part) => part[0])
            .join("")
            .toLocaleUpperCase("vi")}
        </div>
        <div>
          <small>HỒ SƠ CÁ NHÂN</small>
          <h1>{name}</h1>
          <p>
            {u.role === "ADMIN" ? "Quản trị viên" : "Ban cán sự"} · {u.username}
          </p>
        </div>
        <span className="profile-badge" data-verified={!!u.emailVerified}>
          {u.emailVerified ? <BadgeCheck size={16} /> : <Mail size={16} />}
          {u.emailVerified ? "Đã xác minh email" : "Chưa xác minh email"}
        </span>
      </header>
      {!u.emailVerified && (
        <section className="panel profile-verification">
          <div className="profile-icon">
            <Mail size={22} />
          </div>
          <div>
            <h2>Xác minh email</h2>
            <p>
              Mở liên kết gửi tới <strong>{u.email}</strong> hoặc nhập mã trong
              thư để mở khóa chỉnh sửa hồ sơ và đổi mật khẩu.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const { code } = values(event);
                void confirmation.run(async () => {
                  await post("/auth/verify-email", {
                    email: u.email,
                    code,
                    purpose: "verify",
                  });
                  onUpdated(await api<User>("/auth/me", token));
                  toast("Đã xác minh email");
                });
              }}
            >
              <CodeInput />
              {confirmation.error && <p role="alert">{confirmation.error}</p>}
              <div className="actions">
                <button className="button primary" disabled={confirmation.busy}>
                  Xác minh
                </button>
                <button
                  type="button"
                  className="button outline"
                  disabled={confirmation.busy}
                  onClick={() =>
                    confirmation.run(async () => {
                      await post("/auth/resend-verification", undefined, token);
                      toast("Đã gửi thư. Mã mới thay thế mã trước đó.");
                    })
                  }
                >
                  Gửi lại email
                </button>
              </div>
            </form>
          </div>
        </section>
      )}
      {notice && <p role="status">{notice}</p>}
      <div className="profile-grid">
        <section className="panel profile-card">
          <div className="profile-card-title">
            <div className="profile-icon">
              <UserRound size={21} />
            </div>
            <div>
              <h2>Thông tin cá nhân</h2>
              <p>Cập nhật tên hiển thị và địa chỉ email.</p>
            </div>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = values(event);
              void profile.run(async () => {
                const updated = await api<User>("/auth/me", token, {
                  method: "PATCH",
                  body: JSON.stringify(data),
                });
                onUpdated(updated);
                if (data.email.trim().toLowerCase() !== u.email) {
                  setPending(data.email.trim());
                  showChange(true);
                  toast("Đã gửi mã và liên kết tới email mới");
                } else toast("Đã cập nhật hồ sơ");
              });
            }}
          >
            <label>
              Họ tên
              <input
                name="fullName"
                autoComplete="name"
                defaultValue={u.fullName}
                maxLength={100}
                required
                disabled={!u.emailVerified}
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={u.email}
                required
                disabled={!u.emailVerified}
              />
            </label>
            {profile.error && <p role="alert">{profile.error}</p>}
            <label>
              Mật khẩu hiện tại
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                disabled={!u.emailVerified}
              />
            </label>
            <button
              className="button primary"
              disabled={profile.busy || !u.emailVerified}
            >
              Lưu hồ sơ
            </button>
          </form>
          {u.emailVerified && (
            <div className="profile-change">
              {!changeForm ? (
                <button className="button outline" onClick={() => showChange(true)}>
                  Nhập mã đổi email
                </button>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = values(event);
                    void replacement.run(async () => {
                      await post("/auth/confirm-email-change", data, token);
                      signInAgain("Đã đổi email. Đăng nhập bằng địa chỉ mới.");
                    });
                  }}
                >
                  <p>
                    Địa chỉ hiện tại chỉ thay đổi sau khi email mới được xác
                    minh.
                  </p>
                  <label>
                    Email mới
                    <input
                      name="email"
                      type="email"
                      defaultValue={pending}
                      required
                    />
                  </label>
                  <CodeInput />
                  {replacement.error && <p role="alert">{replacement.error}</p>}
                  <button className="button outline" disabled={replacement.busy}>
                    Xác nhận email mới
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
        <section className="panel profile-card">
          <div className="profile-card-title">
            <div className="profile-icon">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2>Bảo mật tài khoản</h2>
              <p>Đổi mật khẩu sẽ kết thúc các phiên đăng nhập.</p>
            </div>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = values(event);
              void password.run(async () => {
                await api("/auth/password", token, {
                  method: "PATCH",
                  body: JSON.stringify(data),
                });
                signInAgain("Đã đổi mật khẩu. Vui lòng đăng nhập lại.");
              });
            }}
          >
            <label>
              Mật khẩu hiện tại
              <input
                type="password"
                name="currentPassword"
                autoComplete="current-password"
                required
                disabled={!u.emailVerified}
              />
            </label>
            <label>
              Mật khẩu mới
              <input
                type="password"
                name="newPassword"
                autoComplete="new-password"
                minLength={10}
                required
                disabled={!u.emailVerified}
              />
            </label>
            {password.error && <p role="alert">{password.error}</p>}
            <label>
              Nhập lại mật khẩu mới
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
                disabled={!u.emailVerified}
              />
            </label>
            <button
              className="button primary"
              disabled={password.busy || !u.emailVerified}
            >
              Đổi mật khẩu
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
