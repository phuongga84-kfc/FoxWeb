import { model } from 'mongoose';
import { ClassRoomSchema } from './schemas/class.schema';
import { FundPaymentSchema } from './schemas/fund-payment.schema';
import { FundRoundSchema } from './schemas/fund-round.schema';
import { FundTransactionSchema } from './schemas/fund-transaction.schema';
import { FundSchema } from './schemas/fund.schema';
import { StudentSchema } from './schemas/student.schema';
import { UserSchema } from './schemas/user.schema';

export const ClassRoomModel = model('ClassRoom', ClassRoomSchema);
export const FundPaymentModel = model('FundPayment', FundPaymentSchema);
export const FundRoundModel = model('FundRound', FundRoundSchema);
export const FundTransactionModel = model('FundTransaction', FundTransactionSchema);
export const FundModel = model('Fund', FundSchema);
export const StudentModel = model('Student', StudentSchema);
export const UserModel = model('User', UserSchema);
