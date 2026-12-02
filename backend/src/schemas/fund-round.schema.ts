import { Schema, HydratedDocument, Types } from 'mongoose';

export type FundRoundDocument = HydratedDocument<FundRound>;

export interface FundRound {
  fundId: Types.ObjectId;
  classId: Types.ObjectId;
  name: string;
  amount: number;
  createdBy: Types.ObjectId;
}
export const FundRoundSchema = new Schema<FundRound>({
  fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
  classId: { type: Schema.Types.ObjectId, ref: 'ClassRoom', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, collection: 'fund_rounds' });
