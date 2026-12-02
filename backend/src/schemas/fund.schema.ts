import { Schema, HydratedDocument, Types } from 'mongoose';

export type FundDocument = HydratedDocument<Fund>;

export interface Fund {
  classId: Types.ObjectId;
  name: string;
  createdBy: Types.ObjectId;
}
export const FundSchema = new Schema<Fund>({
  classId: { type: Schema.Types.ObjectId, ref: 'ClassRoom', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, collection: 'funds' });
FundSchema.index({ classId: 1, name: 1 });
