import { Router } from 'express';
import { endpoint, validateBody, authenticate } from '../http/middleware';
import { auth } from '../services';
import { ChangePasswordDto, LoginDto, RegisterDto, UpdateProfileDto } from './auth.dto';

export const authRouter = Router();

authRouter.post('/auth/register', validateBody(RegisterDto), endpoint(async (req, res) => {
  const dto = req.body;
  return auth.register(dto);
}));

authRouter.post('/auth/login', validateBody(LoginDto), endpoint(async (req, res) => {
  const dto = req.body;
  return auth.login(dto);
}));

authRouter.patch('/auth/me', authenticate, validateBody(UpdateProfileDto), endpoint(async (req, res) => {
  const dto = req.body;
  const user = res.locals.user;
  return auth.updateProfile(user.sub, dto);
}));

authRouter.patch('/auth/password', authenticate, validateBody(ChangePasswordDto), endpoint(async (req, res) => {
  const dto = req.body;
  const user = res.locals.user;
  return auth.changePassword(user.sub, dto);
}));
