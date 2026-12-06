import {
  HttpError,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from "../http/errors";
import { signToken } from "../http/token";
import { Model } from "mongoose";
import * as bcrypt from "bcryptjs";
import { User, UserDocument } from "../schemas/user.schema";
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from "./auth.dto";

import { checkPassword, sendChallenge, versionFilter } from "./email-actions";

export function publicUser(user: UserDocument) {
  return {
    id: user.id,
    fullName: user.fullName?.trim() || user.username,
    username: user.username,
    email: user.email,
    role: user.role,
    emailVerified: user.emailVerified === true,
  };
}

export class AuthService {
  constructor(private users: Model<User>) {}
  async register(dto: RegisterDto) {
    const fullName = dto.fullName.trim();
    const username = dto.username.trim().toLowerCase();
    const email = dto.email.trim().toLowerCase();
    if (await this.users.exists({ $or: [{ username }, { email }] }))
      throw new ConflictException("Username hoặc email đã được sử dụng.");
    checkPassword(dto.password, dto.password);
    try {
      const user = await this.users.create({
        fullName,
        username,
        email,
        passwordHash: await bcrypt.hash(dto.password, 12),
        role: "BCS",
      });
      let verificationSent = true;
      try {
        await sendChallenge(user, "verify", email);
      } catch {
        verificationSent = false;
      }
      return { ...this.session(user), verificationSent };
    } catch (error: any) {
      if (error?.code === 11000)
        throw new ConflictException("Username hoặc email đã được sử dụng.");
      throw error;
    }
  }
  async login(dto: LoginDto) {
    const user = await this.users
      .findOne({
        $or: [
          { username: dto.login.trim().toLowerCase() },
          { email: dto.login.trim().toLowerCase() },
        ],
      })
      .select("+passwordHash");
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash)))
      throw new UnauthorizedException("Thông tin đăng nhập không đúng.");
    return this.session(user);
  }
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.users.findById(userId).select("+passwordHash");
    if (!user) throw new UnauthorizedException("Phiên đăng nhập không hợp lệ.");
    if (!user.emailVerified)
      throw new ForbiddenException(
        "Hãy xác minh email trong trang Tài khoản trước.",
      );
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash)))
      throw new UnauthorizedException("Mật khẩu hiện tại không đúng.");
    const fullName = dto.fullName.trim();
    const email = dto.email.trim().toLowerCase();
    const changingEmail = email !== user.email;
    if (changingEmail) await sendChallenge(user, "change", email);
    const updated = await this.users.findOneAndUpdate(
      {
        _id: user.id,
        authVersion: versionFilter(user.authVersion ?? 0),
        emailVerified: true,
      },
      { $set: { fullName } },
      { new: true },
    );
    if (!updated)
      throw new ConflictException("Tài khoản đã thay đổi. Vui lòng thử lại.");
    return publicUser(updated);
  }
  async me(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new UnauthorizedException("Phiên đăng nhập không hợp lệ.");
    return publicUser(user);
  }
  async resend(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new UnauthorizedException("Phiên đăng nhập không hợp lệ.");
    if (!user.emailVerified) await sendChallenge(user, "verify", user.email);
    return { ok: true };
  }
  async forgot(email: string) {
    if (!process.env.SMTP_URL || !process.env.MAIL_FROM)
      throw new HttpError(503, "Dịch vụ gửi email chưa được cấu hình.");
    const user = await this.users.findOne({ email: email.toLowerCase() });
    if (user) void sendChallenge(user, "reset", user.email).catch(() => {});
    return { ok: true };
  }
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findById(userId).select("+passwordHash");
    if (!user) throw new UnauthorizedException("Phiên đăng nhập không hợp lệ.");
    if (!user.emailVerified)
      throw new ForbiddenException(
        "Hãy xác minh email trong trang Tài khoản trước.",
      );
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash)))
      throw new UnauthorizedException("Mật khẩu hiện tại không đúng.");
    checkPassword(dto.newPassword, dto.confirmPassword);
    const result = await this.users.updateOne(
      {
        _id: user.id,
        authVersion: versionFilter(user.authVersion ?? 0),
        emailVerified: true,
      },
      {
        $set: { passwordHash: await bcrypt.hash(dto.newPassword, 12) },
        $inc: { authVersion: 1 },
        $unset: { passwordRecovery: 1, emailReplacement: 1 },
      },
    );
    if (!result.matchedCount)
      throw new ConflictException("Tài khoản đã thay đổi. Vui lòng thử lại.");
    return { message: "Đã đổi mật khẩu." };
  }
  private session(user: UserDocument) {
    const payload = { sub: user.id, version: user.authVersion ?? 0 };
    return { accessToken: signToken(payload), user: publicUser(user) };
  }
}
