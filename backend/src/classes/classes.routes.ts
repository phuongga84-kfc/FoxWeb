import { Router } from 'express';
import { endpoint, validateBody, requireAdmin } from '../http/middleware';
import { classes } from '../services';
import { CreateClassDto, InviteDto } from './classes.dto';

export const classesRouter = Router();

classesRouter.get('/classes', endpoint(async (req, res) => {
  const user = res.locals.user;
  return classes.list(user);
}));

classesRouter.post('/classes', validateBody(CreateClassDto), endpoint(async (req, res) => {
  const body = req.body;
  const user = res.locals.user;
  return classes.create(body.name, user);
}));

classesRouter.post('/classes/:id/invitations', validateBody(InviteDto), endpoint(async (req, res) => {
  const id = req.params.id as string;
  const body = req.body;
  const user = res.locals.user;
  return classes.invite(id, body.identifier, user);
}));

classesRouter.delete('/classes/:id/members/:memberId', requireAdmin, endpoint(async (req, res) => {
  const id = req.params.id as string;
  const memberId = req.params.memberId as string;
  return classes.removeMember(id, memberId);
}));

classesRouter.delete('/classes/:id', endpoint(async (req, res) => {
  const id = req.params.id as string;
  const user = res.locals.user;
  return classes.remove(id, user);
}));
