import { Schema, HydratedDocument, Types } from 'mongoose';
export type StudentDocument = HydratedDocument<Student>;

export interface Student {
  classId: Types.ObjectId;
  studentCode: string;
  fullName: string;
  dateOfBirth: Date;
  address?: string;
  phone?: string;
  email?: string;
  gender?: string;
  ethnicity?: string;
  position?: string;
}
export const StudentSchema = new Schema<Student>({
  classId: { type: Schema.Types.ObjectId, ref: 'ClassRoom', required: true, index: true },
  studentCode: { type: String, required: true, trim: true },
  fullName: { type: String, required: true, trim: true, maxlength: 160 },
  dateOfBirth: { type: Date, required: true },
  address: { type: String, trim: true, maxlength: 250 },
  phone: { type: String, trim: true, maxlength: 30 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  gender: { type: String, trim: true, maxlength: 80 },
  ethnicity: { type: String, trim: true, maxlength: 80 },
  position: { type: String, trim: true, maxlength: 80 },
}, { timestamps: true });
StudentSchema.index({ classId: 1, studentCode: 1 }, { unique: true });
