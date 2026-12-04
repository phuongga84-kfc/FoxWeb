import { AccountsService } from './accounts/accounts.service';
import { AuthService } from './auth/auth.service';
import { ClassesService } from './classes/classes.service';
import { StudentsService } from './students/students.service';
import { FundsService } from './funds/funds.service';
import { ClassRoomModel, FundModel, FundPaymentModel, FundRoundModel, FundTransactionModel, StudentModel, UserModel } from './models';

export const auth = new AuthService(UserModel);
export const accounts = new AccountsService(UserModel, ClassRoomModel);
export const classes = new ClassesService(ClassRoomModel, StudentModel, UserModel);
export const funds = new FundsService(FundModel, FundTransactionModel, FundRoundModel, FundPaymentModel, StudentModel, classes);
export const students = new StudentsService(StudentModel, classes, funds);
