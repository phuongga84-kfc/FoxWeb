import { Schema, HydratedDocument, Types } from 'mongoose';

export type FundTransactionDocument = HydratedDocument<FundTransaction>;
export type FundTransactionType = 'INCOME' | 'EXPENSE';
export type FundTransactionActorSource = 'WEBSITE' | 'FOXAI';

export type TransactionSnapshot = Pick<FundTransaction, 'type' | 'amount' | 'description' | 'occurredAt' | 'actorName' | 'approverName' | 'sourcePaymentId'>;

export type TransactionChange = {
  _id: Types.ObjectId;
  action: 'EDIT' | 'DELETE' | 'PAYMENT_REOPEN';
  changedAt: Date;
  changedBy: Types.ObjectId;
  changedByName: string;
  before: TransactionSnapshot;
  after?: TransactionSnapshot;
};

export interface FundTransaction {
  fundId: Types.ObjectId;
  classId: Types.ObjectId;
  type: FundTransactionType;
  amount: number;
  description: string;
  occurredAt: Date;
  // FoxAI authors are Discord accounts and do not have website User ObjectIds.
  actorId?: Types.ObjectId;
  actorName: string;
  approverName: string;
  actorSource: FundTransactionActorSource;
  externalActorId?: string;
  sourcePaymentId?: Types.ObjectId;
  revision?: number;
  deletedAt?: Date;
  history?: TransactionChange[];
}
export const FundTransactionSchema = new Schema<FundTransaction>({
  fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
  classId: { type: Schema.Types.ObjectId, ref: 'ClassRoom', required: true, index: true },
  type: { type: String, required: true, enum: ['INCOME', 'EXPENSE'] },
  amount: { type: Number, required: true, min: 0.01 },
  description: { type: String, required: true, trim: true, maxlength: 250 },
  occurredAt: { type: Date, required: true, index: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, required: true, trim: true, maxlength: 160 },
  approverName: { type: String, required: true, trim: true, maxlength: 160 },
  actorSource: { type: String, required: true, enum: ['WEBSITE', 'FOXAI'], default: 'WEBSITE' },
  externalActorId: { type: String, trim: true, maxlength: 32 },
  sourcePaymentId: { type: Schema.Types.ObjectId, ref: 'FundPayment' },
  revision: { type: Number, default: 0, min: 0 },
  deletedAt: { type: Date },
  history: { type: [Object], default: undefined, select: false },
}, { timestamps: true, collection: 'fund_transactions' });
FundTransactionSchema.index({ sourcePaymentId: 1 }, { unique: true, sparse: true });
FundTransactionSchema.index({ fundId: 1, occurredAt: -1 });
