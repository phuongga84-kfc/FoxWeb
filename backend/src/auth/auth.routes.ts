import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { HttpError } from "../http/errors";
import { checkPassword, consumeChallenge } from "./email-actions";
import { endpoint, validateBody, authenticate } from "../http/middleware";
import { auth } from "../services";
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
  EmailDto,
  EmailProofDto,
  VerifyEmailDto,
  ResetPasswordDto,
} from "./auth.dto";

export const authRouter = Router();
const limit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Quá nhiều yêu cầu. Vui lòng thử lại sau." },
});
function proof(dto: EmailProofDto) {
  if (dto.token && !dto.email && !dto.code) return { token: dto.token };
  if (!dto.token && dto.email && dto.code)
    return { email: dto.email.toLowerCase(), code: dto.code };
  throw new HttpError(400, "Hãy dùng một mã hoặc một liên kết xác minh.");
}
authRouter.get(
  "/auth/me",
  authenticate,
  endpoint(async (_req, res) => auth.me(res.locals.user.sub)),
);
authRouter.post(
  "/auth/resend-verification",
  limit,
  authenticate,
  endpoint(async (_req, res) => auth.resend(res.locals.user.sub)),
);
authRouter.post(
  "/auth/verify-email",
  limit,
  validateBody(VerifyEmailDto),
  endpoint(async (req) => {
    const value = proof(req.body);
    if (req.body.purpose === "change" && !("token" in value))
      throw new HttpError(400, "Hãy nhập mã đổi email trong trang Tài khoản.");
    return consumeChallenge(req.body.purpose, value);
  }),
);
authRouter.post(
  "/auth/confirm-email-change",
  limit,
  authenticate,
  validateBody(EmailProofDto),
  endpoint(async (req, res) =>
    consumeChallenge("change", proof(req.body), undefined, res.locals.user.sub),
  ),
);
authRouter.post(
  "/auth/forgot-password",
  limit,
  validateBody(EmailDto),
  endpoint(async (req) => auth.forgot(req.body.email)),
);
authRouter.post(
  "/auth/reset-password",
  limit,
  validateBody(ResetPasswordDto),
  endpoint(async (req) => {
    checkPassword(req.body.newPassword, req.body.confirmPassword);
    return consumeChallenge("reset", proof(req.body), req.body.newPassword);
  }),
);

authRouter.post(
  "/auth/register",
  limit,
  validateBody(RegisterDto),
  endpoint(async (req, res) => {
    const dto = req.body;
    return auth.register(dto);
  }),
);

authRouter.post(
  "/auth/login",
  limit,
  validateBody(LoginDto),
  endpoint(async (req, res) => {
    const dto = req.body;
    return auth.login(dto);
  }),
);

authRouter.patch(
  "/auth/me",
  authenticate,
  validateBody(UpdateProfileDto),
  endpoint(async (req, res) => {
    const dto = req.body;
    const user = res.locals.user;
    return auth.updateProfile(user.sub, dto);
  }),
);

authRouter.patch(
  "/auth/password",
  authenticate,
  validateBody(ChangePasswordDto),
  endpoint(async (req, res) => {
    const dto = req.body;
    const user = res.locals.user;
    return auth.changePassword(user.sub, dto);
  }),
);
