import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";

import { UserModel as User } from "../models";
import { UserDocument } from "../schemas/user.schema";
import { HttpError } from "../http/errors";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
function need<T>(value: T, status: number, message: string): NonNullable<T> {
  if (!value) throw new HttpError(status, message);
  return value;
}
export function versionFilter(version: number) {
  return version === 0 ? { $in: [0, null] } : version;
}
export function checkPassword(password: string, confirm: string) {
  if (password !== confirm || Buffer.byteLength(password) > 72)
    throw new HttpError(
      400,
      "Mật khẩu xác nhận phải khớp và mật khẩu tối đa 72 byte.",
    );
}

const fields = {
  verify: "emailConfirmation",
  change: "emailReplacement",
  reset: "passwordRecovery",
} as const;
export type Purpose = keyof typeof fields;
type Account = UserDocument;
type Proof = { token: string } | { email: string; code: string };
const expiresIn = 30 * 60_000;
const cooldown = 60_000;
const codeDigest = (secret: string, code: string) =>
  createHmac("sha256", process.env.JWT_SECRET!)
    .update(secret + ":" + code)
    .digest("hex");

export async function sendChallenge(
  user: Account,
  purpose: Purpose,
  email: string,
) {
  need(
    process.env.SMTP_URL && process.env.MAIL_FROM,
    503,
    "Quản trị viên cần cấu hình dịch vụ gửi email",
  );
  if (purpose === "change")
    need(!(await User.exists({ email })), 409, "Email đã được sử dụng");
  const field = fields[purpose],
    now = Date.now();
  const token = randomBytes(32).toString("base64url");
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const tokenHash = digest(token);
  const challenge = {
    email,
    tokenHash,
    codeHash: codeDigest(tokenHash, code),
    expiresAt: new Date(now + expiresIn),
    sentAt: new Date(now),
    attempts: 5,
    version: user.authVersion ?? 0,
  };
  const reserved = await User.updateOne(
    {
      _id: user._id,

      authVersion: versionFilter(user.authVersion ?? 0),
      email: user.email,
      ...(purpose === "verify" ? { emailVerified: { $ne: true } } : {}),
      [field + ".sentAt"]: { $not: { $gt: new Date(now - cooldown) } },
    },
    { $set: { [field]: challenge } },
  );
  need(
    reserved.matchedCount,
    429,
    "Vui lòng chờ ít nhất 60 giây trước khi gửi lại.",
  );
  const title =
    purpose === "reset"
      ? "Đặt lại mật khẩu"
      : purpose === "change"
        ? "Xác minh địa chỉ email mới"
        : "Xác minh tài khoản";
  const path = purpose === "reset" ? "/forgot-password" : "/verify-email";
  try {
    const link = new URL(
      path,
      process.env.MAIL_WEB_ORIGIN ||
        process.env.WEB_ORIGIN?.split(",")[0]?.trim() ||
        "http://localhost:5173",
    );
    if (!["http:", "https:"].includes(link.protocol))
      throw new Error("Invalid mail link origin");
    link.searchParams.set("purpose", purpose);
    link.hash = token;
    const smtp = new URL(process.env.SMTP_URL!);
    const transport = nodemailer.createTransport({
      host: smtp.hostname,
      port: Number(smtp.port || (smtp.protocol === "smtps:" ? 465 : 587)),
      secure: smtp.protocol === "smtps:",
      requireTLS: smtp.protocol !== "smtps:",
      auth: {
        user: decodeURIComponent(smtp.username),
        pass: decodeURIComponent(smtp.password),
      },
      dnsTimeout: 5000,
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 10000,
    });
    await transport.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: "FoxClass · " + title,
      text:
        title +
        " cho tài khoản FoxClass.\n\nMã xác thực: " +
        code +
        "\n\nHoặc mở liên kết này: " +
        link.href +
        "\n\nCó hiệu lực trong 30 phút và chỉ dùng một lần.",
    });
  } catch {
    await User.updateOne(
      { _id: user._id, [field + ".tokenHash"]: tokenHash },
      { $unset: { [field]: 1 } },
    );
    throw new HttpError(503, "Chưa gửi được thư. Vui lòng thử lại sau.");
  }
}

export async function consumeChallenge(
  purpose: Purpose,
  proof: Proof,
  newPassword?: string,
  actorId?: string,
) {
  const field = fields[purpose];
  const filter = {
    ...(actorId ? { _id: actorId } : {}),
    [field + ".expiresAt"]: { $gt: new Date() },
    ...(purpose === "verify" ? { emailVerified: { $ne: true } } : {}),
    ...("token" in proof
      ? { [field + ".tokenHash"]: digest(proof.token) }
      : {
          [field + ".email"]: proof.email,
          ...(purpose === "change" ? {} : { email: proof.email }),
          [field + ".attempts"]: { $gt: 0 },
        }),
  };
  const error =
    "Mã hoặc liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng.";
  const u = need(await User.findOne(filter).select("+" + field), 400, error);
  const detail = need(u[field], 400, error);
  need(
    detail.version === (u.authVersion ?? 0) && detail.email && detail.tokenHash,
    400,
    error,
  );
  const same = {
    ...filter,
    _id: u._id,
    authVersion: versionFilter(u.authVersion ?? 0),
    [field + ".tokenHash"]: detail.tokenHash,
  };
  if (
    "code" in proof &&
    codeDigest(detail.tokenHash!, proof.code) !== detail.codeHash
  ) {
    await User.updateOne(same, { $inc: { [field + ".attempts"]: -1 } });
    throw new HttpError(400, error);
  }
  const reset = purpose === "reset";
  const revoke = reset || purpose === "change";
  const hash = reset ? await bcrypt.hash(newPassword!, 12) : undefined;
  const updated = await User.findOneAndUpdate(
    { ...same, [field + ".expiresAt"]: { $gt: new Date() } },
    {
      $set: {
        emailVerified: true,
        ...(purpose === "change" ? { email: detail.email } : {}),
        ...(hash ? { passwordHash: hash } : {}),
      },
      $unset: revoke
        ? {
            emailConfirmation: 1,
            emailReplacement: 1,
            passwordRecovery: 1,
          }
        : { [field]: 1 },
      ...(revoke ? { $inc: { authVersion: 1 } } : {}),
    },
  ).catch((error) => {
    if (error?.code === 11000)
      throw new HttpError(409, "Email đã được sử dụng.");
    throw error;
  });
  need(updated, 400, error);
  return { ok: true, reauthenticate: revoke };
}
