import { Router } from 'express';
import { endpoint, validateBody } from '../http/middleware';
import { students } from '../services';
import { DeleteStudentDto, StudentDto } from './student.dto';
import { BadRequestException } from '../http/errors';
import multer from 'multer';
const upload = multer({ limits: { fileSize: 8 * 1024 * 1024 } });

export const studentsRouter = Router();

studentsRouter.get('/classes/:classId/students', endpoint(async (req, res) => {
  const id = req.params.classId as string;
  const search = req.query.search as string;
  const user = res.locals.user;
  return students.list(id, user, search);
}));

studentsRouter.post('/classes/:classId/students', validateBody(StudentDto), endpoint(async (req, res) => {
  const id = req.params.classId as string;
  const dto = req.body;
  const user = res.locals.user;
  return students.create(id, dto, user);
}));

studentsRouter.patch('/classes/:classId/students/:studentId', validateBody(StudentDto), endpoint(async (req, res) => {
  const id = req.params.classId as string;
  const studentId = req.params.studentId as string;
  const dto = req.body;
  const user = res.locals.user;
  return students.update(id, studentId, dto, user);
}));

studentsRouter.delete('/classes/:classId/students/:studentId', validateBody(DeleteStudentDto), endpoint(async (req, res) => {
  const id = req.params.classId as string;
  const studentId = req.params.studentId as string;
  const user = res.locals.user;
  return students.remove(id, studentId, user, req.body);
}));

studentsRouter.get('/classes/:classId/students/template', endpoint(async (req, res) => {
  const id = req.params.classId as string;
  const user = res.locals.user;
  const data = await students.workbook(id, user, true);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="FoxClass-student-template.xlsx"');
  res.send(Buffer.from(data));
}));

studentsRouter.get('/classes/:classId/students/export', endpoint(async (req, res) => {
  const id = req.params.classId as string;
  const fields = req.query.fields as string;
  const user = res.locals.user;
  const data = await students.workbook(id, user, false, fields?.split(',') || undefined);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="FoxClass-students.xlsx"');
  res.send(Buffer.from(data));
}));

studentsRouter.post('/classes/:classId/students/import', upload.single('file'), endpoint(async (req, res) => {
  const file = req.file;
  if (file && !/\.xlsx$/i.test(file.originalname)) throw new BadRequestException('Chỉ hỗ trợ file .xlsx.');
  return students.import(req.params.classId as string, file, res.locals.user);
}));
