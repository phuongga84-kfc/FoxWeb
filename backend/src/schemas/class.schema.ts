import { Schema, HydratedDocument, Types } from 'mongoose';
export type ClassDocument = HydratedDocument<ClassRoom>;

export interface ClassRoom {
  name: string;
  memberIds: Types.ObjectId[];
  createdBy: Types.ObjectId;
}
export const ClassRoomSchema = new Schema<ClassRoom>({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  memberIds: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], required: true, default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
