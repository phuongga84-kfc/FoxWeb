import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, BadgeCheck, KeyRound } from "lucide-react";
import { api } from "./api";
import "./account-security.css";

export function post<T = unknown>(path: string, body?: object, token?: string) {
  return api<T>(path, token, {
    method: "POST",
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

export function values(event: FormEvent<HTMLFormElement>) {
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<
    string,
    string
  >;
}
export function CodeInput() {
  const [code, setCode] = useState("");
  return (
    <label className="profile-code-label">
      Mã xác thực 6 chữ số
      <span className="profile-code-field">
        <input
          className="profile-code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          value={code}
          onChange={(event) =>
            setCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6))
          }
          required
        />
        <span className="profile-code-slots" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <span
              key={i}
              data-filled={!!code[i]}
              data-next={i === Math.min(code.length, 5)}
            >
              {code[i] || "–"}
            </span>
          ))}
        </span>
      </span>
    </label>
  );
}
export function useSubmission() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Có lỗi xảy ra. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

export default function AccountSecurity({
  recovery,
  onComplete,
}: {
  recovery: boolean;
  onComplete: (reauthenticate: boolean, message: string) => Promise<void>;
}) {
  const [params] = useSearchParams();
  const [token] = useState(() => location.hash.slice(1));
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const request = useSubmission(),
    submit = useSubmission();
  const purpose = params.get("purpose") === "change" ? "change" : "verify";
  async function send(address: string) {
    await post("/auth/forgot-password", { email: address });
    setEmail(address);
    setSent(true);
  }
  return (
    <main className="auth-screen">
      <section className="auth-card profile-card profile-recovery">
        <div className="profile-icon">
          {recovery ? <KeyRound size={22} /> : <BadgeCheck size={22} />}
        </div>
        <h1>
          {recovery
            ? token || sent
              ? "Đặt lại mật khẩu"
              : "Quên mật khẩu"
            : "Xác minh email"}
        </h1>
        {recovery && !token && !sent ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const { email } = values(event);
              void request.run(() => send(email));
            }}
          >
            <p>
              Nhập email của tài khoản FoxClass để nhận mã hoặc liên kết đặt
              lại.
            </p>
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                defaultValue={email}
              />
            </label>
            <button className="button primary" disabled={request.busy}>
              Gửi yêu cầu
            </button>
          </form>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = values(event);
              void submit.run(async () => {
                const proof = token
                  ? { token }
                  : { email: recovery ? email : data.email, code: data.code };
                if (recovery) {
                  await post("/auth/reset-password", {
                    ...proof,
                    newPassword: data.newPassword,
                    confirmPassword: data.confirmPassword,
                  });
                  await onComplete(
                    true,
                    "Đã đặt lại mật khẩu. Hãy đăng nhập lại.",
                  );
                } else {
                  const result = await post<{ reauthenticate: boolean }>(
                    "/auth/verify-email",
                    { ...proof, purpose },
                  );
                  await onComplete(result.reauthenticate, "Đã xác minh email.");
                }
              });
            }}
          >
            {!token && !recovery && (
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </label>
            )}
            {!token && <CodeInput />}
            {recovery && (
              <>
                <p role="status">
                  {sent
                    ? "Nếu email có tài khoản, mã và liên kết sẽ được gửi tới hộp thư của bạn."
                    : "Nhập mật khẩu mới cho tài khoản FoxClass."}
                </p>
                <label>
                  Mật khẩu mới
                  <input
                    name="newPassword"
                    type="password"
                    minLength={10}
                    maxLength={128}
                    autoComplete="new-password"
                    required
                  />
                </label>
                <label>
                  Nhập lại mật khẩu
                  <input
                    name="confirmPassword"
                    type="password"
                    minLength={10}
                    maxLength={128}
                    autoComplete="new-password"
                    required
                  />
                </label>
              </>
            )}
            <button className="button primary" disabled={submit.busy}>
              {recovery ? "Đặt lại mật khẩu" : "Xác minh email"}
            </button>
            {sent && (
              <div className="actions">
                <button
                  type="button"
                  className="button"
                  disabled={request.busy}
                  onClick={() => request.run(() => send(email))}
                >
                  Gửi lại mã
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => setSent(false)}
                >
                  Đổi địa chỉ
                </button>
              </div>
            )}
          </form>
        )}
        {(request.error || submit.error) && (
          <p role="alert">{request.error || submit.error}</p>
        )}
        <Link to="/login" className="profile-back">
          <ArrowLeft size={16} /> Quay lại đăng nhập
        </Link>
      </section>
    </main>
  );
}
