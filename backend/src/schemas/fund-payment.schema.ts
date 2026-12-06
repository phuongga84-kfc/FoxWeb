import { Schema, HydratedDocument, Types } from 'mongoose';

export type FundPaymentDocument = HydratedDocument<FundPayment>;

export interface FundPayment {
  fundId: Types.ObjectId;
  roundId: Types.ObjectId;
  classId: Types.ObjectId;
  studentId: string;
  studentName: string;
  studentCode: string;
  amount: number;
  paid: boolean;
  paidAt?: Date;
  removedAt?: Date;
}
export const FundPaymentSchema = new Schema<FundPayment>({
  fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
  roundId: { type: Schema.Types.ObjectId, ref: 'FundRound', required: true, index: true },
  classId: { type: Schema.Types.ObjectId, ref: 'ClassRoom', required: true, index: true },
  studentId: { type: String, required: true },
  studentName: { type: String, required: true, trim: true, maxlength: 160 },
  studentCode: { type: String, required: true, trim: true, maxlength: 50 },
  amount: { type: Number, required: true, min: 0.01 },
  paid: { type: Boolean, required: true, default: false, index: true },
  paidAt: { type: Date },
  removedAt: { type: Date },
}, { timestamps: true, collection: 'fund_payments' });
FundPaymentSchema.index({ roundId: 1, studentId: 1 }, { unique: true });
