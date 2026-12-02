import jwt, { SignOptions } from 'jsonwebtoken';

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('Hãy cấu hình JWT_SECRET.');
  return process.env.JWT_SECRET;
}
export function signToken(payload: object) {
  return jwt.sign(payload, secret(), { algorithm: 'HS256', expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as SignOptions['expiresIn'] });
}
export function verifyToken(token: string) {
  return jwt.verify(token, secret(), { algorithms: ['HS256'] });
}
