import { Router } from 'express';
import { endpoint, requireAdmin } from '../http/middleware';
import { accounts } from '../services';


export const accountsRouter = Router();

accountsRouter.get('/admin/accounts/bcs', requireAdmin, endpoint(async (req, res) => {
  return accounts.listBcs();
}));

accountsRouter.delete('/admin/accounts/bcs/:id', requireAdmin, endpoint(async (req, res) => {
  const id = req.params.id as string;
  return accounts.removeBcs(id);
}));
