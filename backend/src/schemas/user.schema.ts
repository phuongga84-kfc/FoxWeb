import { Schema, HydratedDocument } from "mongoose";

export type UserDocument = HydratedDocument<User>;
export type UserRole = "ADMIN" | "BCS";

export interface EmailChallenge {
  email: string;
  tokenHash: string;
  codeHash: string;
  expiresAt: Date;
  sentAt: Date;
  attempts: number;
  version: number;
}
const challengeSchema = new Schema<EmailChallenge>(
  {
    email: String,
    tokenHash: String,
    codeHash: String,
    expiresAt: Date,
    sentAt: Date,
    attempts: Number,
    version: Number,
  },
  { _id: false },
);
export interface User {
  emailVerified?: boolean;
  authVersion?: number;
  emailConfirmation?: EmailChallenge;
  emailReplacement?: EmailChallenge;
  passwordRecovery?: EmailChallenge;
  fullName: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}
export const UserSchema = new Schema<User>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerified: { type: Boolean, default: false },
    authVersion: { type: Number, default: 0 },
    emailConfirmation: { type: challengeSchema, select: false },
    emailReplacement: { type: challengeSchema, select: false },
    passwordRecovery: { type: challengeSchema, select: false },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: ["ADMIN", "BCS"],
      default: "BCS",
    },
  },
  { timestamps: true },
);
for (const key of [
  "emailConfirmation",
  "emailReplacement",
  "passwordRecovery",
]) {
  UserSchema.index({ [key + ".tokenHash"]: 1 }, { sparse: true });
}
UserSchema.index({ "emailReplacement.email": 1 }, { sparse: true });
