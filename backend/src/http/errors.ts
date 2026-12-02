export class HttpError extends Error {
  constructor(readonly status: number, readonly detail: string | string[]) {
    super(Array.isArray(detail) ? detail.join(', ') : detail);
  }
}
export class BadRequestException extends HttpError {
  constructor(message: string) { super(400, message); }
}
export class UnauthorizedException extends HttpError {
  constructor(message: string) { super(401, message); }
}
export class ForbiddenException extends HttpError {
  constructor(message: string) { super(403, message); }
}
export class NotFoundException extends HttpError {
  constructor(message: string) { super(404, message); }
}
export class ConflictException extends HttpError {
  constructor(message: string) { super(409, message); }
}
