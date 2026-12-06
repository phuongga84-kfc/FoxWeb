import type { ErrorRequestHandler, Request, RequestHandler, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { MulterError } from 'multer';
import { HttpError } from './errors';
import { verifyToken } from './token';
import { UserModel } from '../models';

export function endpoint(handler: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    handler(req, res).then(value => {
      if (!res.headersSent) res.status(req.method === 'POST' ? 201 : 200).json(value);
    }).catch(next);
  };
}
export function validateBody<T extends object>(dto: new () => T): RequestHandler {
  return (req, res, next) => {
    if (Array.isArray(req.body) || (req.body != null && typeof req.body !== 'object')) return next(new HttpError(400, 'Dữ liệu không hợp lệ.'));
    const value = plainToInstance(dto, req.body ?? {});
    const errors = validateSync(value, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length) return next(new HttpError(400, errors.flatMap(error => Object.values(error.constraints ?? {}))));
    req.body = value;
    next();
  };
}
export const authenticate: RequestHandler = async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return next(new HttpError(401, 'Vui lòng đăng nhập.'));
  let payload;
  try { payload = verifyToken(token); }
  catch { return next(new HttpError(401, 'Phiên đăng nhập đã hết hạn.')); }
  if (typeof payload === 'string' || !payload.sub) return next(new HttpError(401, 'Phiên đăng nhập không hợp lệ.'));
  try {
    const account = await UserModel.findById(payload.sub).select('role fullName username authVersion').lean();
    if (!account || (payload.version ?? 0) !== (account.authVersion ?? 0)) return next(new HttpError(401, 'Phiên đăng nhập không hợp lệ.'));
    res.locals.user = { sub: String(account._id), username: account.username, fullName: account.fullName, role: account.role };
    next();
  } catch (error) { next(error); }
};
export const requireAdmin: RequestHandler = (_req, res, next) => {
  next(res.locals.user.role === 'ADMIN' ? undefined : new HttpError(403, 'Bạn không có quyền thực hiện thao tác này.'));
};
export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error instanceof MulterError ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400) : error.status || 500;
  const message = error instanceof HttpError ? error.detail : status >= 500 ? 'Internal server error' : error.message;
  res.status(status).json({ statusCode: status, message, ...(status < 500 && { error: STATUS_CODES[status] }) });
};
