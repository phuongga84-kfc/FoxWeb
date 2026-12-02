import { Schema, HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;
export type UserRole = 'ADMIN' | 'BCS';

export interface User {
  fullName: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}
export const UserSchema = new Schema<User>({
  fullName: { type: String, required: true, trim: true, maxlength: 160 },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ['ADMIN', 'BCS'], default: 'BCS' },
}, { timestamps: true });
