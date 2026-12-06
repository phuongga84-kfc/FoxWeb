import { Router } from 'express';
import { endpoint, validateBody } from '../http/middleware';
import { funds } from '../services';
import { CreateFundDto, CreateRoundDto, CreateTransactionDto, DeleteTransactionDto, RemoveRoundPaymentsDto, UpdatePaymentDto, UpdateTransactionDto } from './funds.dto';
import { BadRequestException } from '../http/errors';

export const fundsRouter = Router();

fundsRouter.get('/classes/:classId/funds', endpoint(async (req, res) => {
  const classId = req.params.classId as string;
  const user = res.locals.user;
  return funds.list(classId, user);
}));

fundsRouter.post('/classes/:classId/funds', validateBody(CreateFundDto), endpoint(async (req, res) => {
  const classId = req.params.classId as string;
  const body = req.body;
  const user = res.locals.user;
  return funds.create(classId, body.name, user);
}));

fundsRouter.delete('/funds/:fundId', endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const user = res.locals.user;
  return funds.remove(fundId, user);
}));

fundsRouter.get('/funds/:fundId/transactions', endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const from = req.query.from as string;
  const to = req.query.to as string;
  const sortBy = req.query.sortBy as string;
  const direction = req.query.direction as string;
  const user = res.locals.user;
  if (direction && !['asc', 'desc'].includes(direction)) throw new BadRequestException('Thứ tự sắp xếp không hợp lệ.');
  return funds.listTransactions(fundId, user, { from, to, sortBy, direction });
}));

fundsRouter.post('/funds/:fundId/transactions', validateBody(CreateTransactionDto), endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const body = req.body;
  const user = res.locals.user;
  return funds.createTransaction(fundId, body, user);
}));

fundsRouter.get('/funds/:fundId/transactions/history', endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const rawPage = req.query.page ?? '1';
  if (typeof rawPage !== 'string' || !/^-?\d+$/.test(rawPage)) throw new BadRequestException('Validation failed (numeric string is expected)');
  const page = Number(rawPage);
  const user = res.locals.user;
  return funds.listTransactionHistory(fundId, user, page);
}));

fundsRouter.patch('/funds/:fundId/transactions/:transactionId', validateBody(UpdateTransactionDto), endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const transactionId = req.params.transactionId as string;
  const body = req.body;
  const user = res.locals.user;
  return funds.updateTransaction(fundId, transactionId, body, user);
}));

fundsRouter.delete('/funds/:fundId/transactions/:transactionId', validateBody(DeleteTransactionDto), endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const transactionId = req.params.transactionId as string;
  const body = req.body;
  const user = res.locals.user;
  return funds.deleteTransaction(fundId, transactionId, body.revision, user);
}));

fundsRouter.get('/funds/:fundId/rounds', endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const user = res.locals.user;
  return funds.listRounds(fundId, user);
}));

fundsRouter.post('/funds/:fundId/rounds', validateBody(CreateRoundDto), endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const body = req.body;
  const user = res.locals.user;
  return funds.createRound(fundId, body, user);
}));

fundsRouter.post('/funds/:fundId/rounds/:roundId/payments/remove', validateBody(RemoveRoundPaymentsDto), endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const roundId = req.params.roundId as string;
  return funds.removeRoundPayments(fundId, roundId, req.body.paymentIds, res.locals.user);
}));

fundsRouter.post('/funds/:fundId/rounds/:roundId/payments/:paymentId', validateBody(UpdatePaymentDto), endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const roundId = req.params.roundId as string;
  const paymentId = req.params.paymentId as string;
  const body = req.body;
  const user = res.locals.user;
  return funds.setPayment(fundId, roundId, paymentId, body.paid, user);
}));

fundsRouter.get('/funds/:fundId/dashboard', endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const user = res.locals.user;
  return funds.dashboard(fundId, user);
}));

fundsRouter.get('/funds/:fundId/export', endpoint(async (req, res) => {
  const fundId = req.params.fundId as string;
  const from = req.query.from as string;
  const to = req.query.to as string;
  const sortBy = req.query.sortBy as string;
  const direction = req.query.direction as string;
  const user = res.locals.user;
  if (direction && !['asc', 'desc'].includes(direction)) throw new BadRequestException('Thứ tự sắp xếp không hợp lệ.');
  const data = await funds.exportWorkbook(fundId, user, { from, to, sortBy, direction });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="FoxClass-quy-${fundId}.xlsx"`);
  res.send(Buffer.from(data as any));
}));
