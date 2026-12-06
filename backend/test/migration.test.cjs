const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const { Workbook } = require('exceljs');
const { createApp } = require('../dist/app');

test('Phiên đăng nhập, quyền lớp, Excel và giao dịch đóng quỹ', async t => {
  const database = 'foxweb_test_' + randomUUID().replaceAll('-', '');
  process.env.JWT_SECRET = randomUUID();
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { dbName: database, serverSelectionTimeoutMS: 5000 });
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/api';

  async function call(path, { method = 'GET', body, token, status = method === 'POST' ? 201 : 200 } = {}) {
    const headers = token ? { Authorization: 'Bearer ' + token } : {};
    if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
    const response = await fetch(base + path, { method, headers, body, signal: AbortSignal.timeout(10000) });
    const data = response.headers.get('content-type')?.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    assert.equal(response.status, status, method + ' ' + path + ' ' + (data.message || ''));
    return data;
  }

  const outbox = [];
  process.env.SMTP_URL = 'smtps://fake:fake@localhost:465';
  process.env.MAIL_FROM = 'FoxClass <test@example.test>';
  t.mock.method(nodemailer, 'createTransport', () => ({ sendMail: async message => { outbox.push(message); } }));
  const mailProof = message => ({
    email: message.to,
    token: new URL(message.text.match(/https?:\/\/\S+/)[0]).hash.slice(1),
    code: message.text.match(/Mã xác thực: ([0-9]{6})/)[1],
  });
  const password = 'local-testing-123';
  for (const username of ['alpha', 'bravo']) {
    await call('/auth/register', { method: 'POST', body: { username, fullName: username, email: username + '@example.test', password } });
  }
  const login = async name => (await call('/auth/login', { method: 'POST', body: { login: name, password } })).accessToken;
  let token = await login('alpha');
  const outsider = await login('bravo');
  await call('/classes', { status: 401 });
  await call('/admin/accounts/bcs', { token, status: 403 });
  const createClass = (name, token) => call('/classes', { method: 'POST', token, body: { name } });
  const room = await createClass('Lớp thử A', token);
  const other = await createClass('Lớp thử B', outsider);
  const roster = '/classes/' + room._id + '/students';
  await call('/classes/' + other._id + '/students', { token, status: 403 });
  const invalid = await call(roster, { method: 'POST', token, body: { unknown: 1 }, status: 400 });
  assert.ok(Array.isArray(invalid.message));

  // Insert the existing collection shape directly, as another FoxLabs service would.
  await mongoose.connection.db.collection('students').insertOne({
    classId: new mongoose.Types.ObjectId(room._id), studentCode: 'SV01', fullName: 'An', dateOfBirth: new Date('2005-01-02'),
  });
  assert.equal((await call(roster + '?search=SV01', { token }))[0].fullName, 'An');
  const book = new Workbook();
  await book.xlsx.load(await call(roster + '/template', { token }));
  book.worksheets[0].addRows([['SV01', 'An', '02/01/2005'], ['SV02', 'Bình', '04/03/2005']]);
  const upload = new FormData();
  upload.append('file', new Blob([await book.xlsx.writeBuffer()]), 'lop.xlsx');
  const imported = await call(roster + '/import', { method: 'POST', token, body: upload });
  assert.equal(imported.imported, 1);
  assert.equal(imported.skipped, 1);
  const exported = new Workbook();
  await exported.xlsx.load(await call(roster + '/export?fields=fullName,studentCode', { token }));
  assert.deepEqual(exported.worksheets[0].getRow(1).values.slice(1), ['Họ tên', 'Mã sinh viên']);

  const fund = await call('/classes/' + room._id + '/funds', { method: 'POST', token, body: { name: 'Quỹ lớp' } });
  const fundPath = '/funds/' + fund._id;
  await call(fundPath + '/dashboard', { token: outsider, status: 403 });
  await call(fundPath + '/rounds', { method: 'POST', token, body: { name: 'Tháng 9', amount: 20000 } });
  const [round] = await call(fundPath + '/rounds', { token });
  const paymentId = round.payments[0]._id;
  const paymentPath = fundPath + '/rounds/' + round._id + '/payments/' + paymentId;
  for (const paid of [true, true, false, false, true]) {
    await call(paymentPath, { method: 'POST', token, body: { paid } });
    const ledger = await call(fundPath + '/transactions', { token });
    assert.equal(ledger.length, paid ? 1 : 0);
    if (paid) assert.equal(ledger[0].sourcePaymentId, paymentId);
    const dashboard = await call(fundPath + '/dashboard', { token });
    assert.equal(dashboard.balance, paid ? 20000 : 0);
    assert.equal(dashboard.paidCount, paid ? 1 : 0);
  }
  const history = await call(fundPath + '/transactions/history?page=1', { token });
  assert.ok(history.items.some(change => change.action === 'PAYMENT_REOPEN'));
  await call(fundPath + '/transactions/history?page=abc', { token, status: 400 });
  await t.test('Chọn sinh viên khi tạo đợt và xóa hàng loạt khỏi đợt', async () => {
    const testFund = await call('/classes/' + room._id + '/funds', {
      method: 'POST', token, body: { name: 'Quỹ thử chọn sinh viên' },
    });
    const testFundPath = '/funds/' + testFund._id;
    const students = await call(roster, { token });
    const ids = students.map(student => student._id);
    const foreign = await call('/classes/' + other._id + '/students', {
      method: 'POST', token: outsider, body: { studentCode: 'SV99', fullName: 'Châu', dateOfBirth: '2005-01-02' },
    });
    const roundsPath = testFundPath + '/rounds';
    const create = (studentIds, status = 201) => call(roundsPath, {
      method: 'POST', token, body: { name: 'Đợt chọn sinh viên', amount: 1000, studentIds }, status,
    });
    for (const invalidIds of [[], [ids[0], ids[0].toUpperCase()], [ids[0], foreign._id], ['invalid'], null]) {
      await create(invalidIds, 400);
    }
    assert.equal((await call(roundsPath, { token })).length, 0);
    const single = await create([ids[1]]);
    assert.deepEqual(single.payments.map(row => row.studentId), [ids[1]]);
    const selected = await create(ids);
    assert.deepEqual(selected.payments.map(row => row.studentId).sort(), [...ids].sort());
    const selectedPath = roundsPath + '/' + selected._id + '/payments/';
    const selectedPaymentIds = selected.payments.map(row => row._id);
    const remove = (paymentIds, status = 201, auth = token) => call(selectedPath + 'remove', {
      method: 'POST', token: auth, body: { paymentIds }, status,
    });
    await call(selectedPath + selectedPaymentIds[0], { method: 'POST', token, body: { paid: true } });
    await remove(selectedPaymentIds, 403, outsider);
    await remove([selectedPaymentIds[0], single.payments[0]._id], 404);
    assert.equal((await call(roundsPath, { token })).find(item => item._id === selected._id).paymentCount, 2);
    const before = await call(testFundPath + '/dashboard', { token });
    const ledgerBefore = await call(testFundPath + '/transactions', { token });
    await remove(selectedPaymentIds);
    await remove(selectedPaymentIds);
    await call(selectedPath + selectedPaymentIds[0], { method: 'POST', token, body: { paid: false }, status: 404 });
    const rounds = await call(roundsPath, { token });
    const removed = rounds.find(item => item._id === selected._id);
    assert.deepEqual(removed.payments, []);
    assert.equal(removed.paymentCount, 0);
    assert.equal(removed.paidCount, 0);
    assert.equal(rounds.find(item => item._id === single._id).paymentCount, 1);
    assert.equal((await call(roster, { token })).length, students.length);
    const after = await call(testFundPath + '/dashboard', { token });
    assert.equal(after.balance, before.balance);
    assert.equal(after.peopleCount, before.peopleCount - 2);
    assert.equal(after.paidCount, before.paidCount - 1);
    assert.equal(after.expectedContributions, before.expectedContributions - 2000);
    assert.deepEqual(await call(testFundPath + '/transactions', { token }), ledgerBefore);
    const workbook = new Workbook();
    await workbook.xlsx.load(await call(testFundPath + '/export', { token }));
    assert.equal(workbook.getWorksheet('Đợt đóng quỹ').rowCount, 2);
  });
  await call('/classes/' + room._id + '/invitations', { method: 'POST', token, body: { identifier: 'bravo' } });
  assert.equal((await call(roster, { token: outsider })).length, 2);
  const originalEmail = 'alpha@example.test';
  const profileBody = { fullName: 'BCS lớp A', email: originalEmail, currentPassword: password };
  await call('/auth/me', { method:'PATCH', token, body:profileBody, status:403 });
  await call('/auth/password', { method:'PATCH', token, body:{currentPassword:password,newPassword:password+'2',confirmPassword:password+'2'}, status:403 });
  const first = mailProof(outbox.find(message => message.to === originalEmail));
  const wrongCode = first.code === '000000' ? '000001' : '000000';
  for (let i=0;i<5;i++) await call('/auth/verify-email',{method:'POST',body:{email:originalEmail,code:wrongCode,purpose:'verify'},status:400});
  await call('/auth/verify-email',{method:'POST',body:{email:originalEmail,code:first.code,purpose:'verify'},status:400});
  await mongoose.connection.db.collection('users').updateOne({email:originalEmail},{$set:{'emailConfirmation.sentAt':new Date(0)}});
  await call('/auth/resend-verification',{method:'POST',token});
  await call('/auth/verify-email',{method:'POST',body:{token:first.token,purpose:'verify'},status:400});
  const resend = mailProof(outbox.at(-1));
  await call('/auth/verify-email',{method:'POST',body:{email:originalEmail,code:resend.code,purpose:'verify'}});
  await call('/auth/verify-email',{method:'POST',body:{token:resend.token,purpose:'verify'},status:400});
  const profile = await call('/auth/me', { method: 'PATCH', token, body: {
    fullName: 'BCS lớp A', email: 'alpha@example.test', currentPassword: password,
  } });
  assert.equal(profile.fullName, 'BCS lớp A');
  await call('/auth/password', { method: 'PATCH', token, body: {
    currentPassword: password, newPassword: password + '2', confirmPassword: password + '2',
  } });
  await call('/auth/login', { method: 'POST', body: { login: 'alpha', password }, status: 401 });
  await call('/auth/me',{token,status:401});
  let replacementPassword = password+'2';
  async function signIn() {
    token=(await call('/auth/login',{method:'POST',body:{login:'alpha',password:replacementPassword}})).accessToken;
  }
  await signIn();
  const newEmail='alpha-changed@example.test';
  assert.equal((await call('/auth/me',{method:'PATCH',token,body:{...profileBody,email:newEmail,currentPassword:replacementPassword}})).email,originalEmail);
  const changed=mailProof(outbox.at(-1));
  await call('/auth/verify-email',{method:'POST',body:{token:changed.token,purpose:'change'}});
  await call('/auth/me',{token,status:401});
  await signIn();
  assert.equal((await call('/auth/me',{token})).email,newEmail);
  const before=outbox.length;
  const recovered=await call('/auth/forgot-password',{method:'POST',body:{email:newEmail}});
  assert.deepEqual(await call('/auth/forgot-password',{method:'POST',body:{email:'unknown@example.test'}}),recovered);
  for(let i=0;i<40&&outbox.length===before;i++)await new Promise(resolve=>setTimeout(resolve,25));
  const recovery=mailProof(outbox.at(-1));
  replacementPassword=password+'3';
  await call('/auth/reset-password',{method:'POST',body:{email:newEmail,code:recovery.code,newPassword:replacementPassword,confirmPassword:replacementPassword}});
  await call('/auth/reset-password',{method:'POST',body:{token:recovery.token,newPassword:replacementPassword,confirmPassword:replacementPassword},status:400});
  await call('/auth/me',{token,status:401});
  await signIn();
  await mongoose.connection.db.collection('users').updateOne({ username: 'alpha' }, { $set: { role: 'ADMIN' } });
  const accounts = await call('/admin/accounts/bcs', { token });
  const bravo = accounts.find(user => user.username === 'bravo');
  assert.ok(bravo);
  await call('/classes/' + room._id + '/members/' + bravo.id, { method: 'DELETE', token });
  await call(roster, { token: outsider, status: 403 });
  const report = new Workbook();
  await report.xlsx.load(await call(fundPath + '/export', { token }));
  assert.deepEqual(report.worksheets.map(sheet => sheet.name), ['Dashboard', 'Giao dịch', 'Đợt đóng quỹ']);
  assert.equal(report.worksheets[0].getCell('A1').value, fund.name);
  assert.equal(report.worksheets[0].getCell('C4').value, 20000);
  assert.equal(report.worksheets[0].getCell('C4').font.color.argb, 'FF146447');
  for (const [sheet, centered] of [[report.worksheets[1], [2, 5, 6]], [report.worksheets[2], [2, 5]]]) {
    for (const rowNumber of [1, 2]) {
      sheet.getRow(rowNumber).eachCell((cell, col) =>
        assert.equal(cell.alignment.horizontal, centered.includes(col) ? 'center' : 'left'));
    }
    assert.equal(sheet.views[0].ySplit, 1);
    assert.ok(sheet.autoFilter);
  }
  assert.ok(report.worksheets[1].getCell('A2').value instanceof Date);
  assert.equal(report.worksheets[1].getCell('C2').value, 20000);
  assert.equal(report.worksheets[1].getCell('C2').font.color.argb, 'FF146447');

  const makeStudent = studentCode => call(roster, { token, method: 'POST',
    body: { studentCode, fullName: 'An', dateOfBirth: '2005-01-02' } });
  for (const removeRoundEntries of [false, true]) {
    for (const removeLinkedTransactions of [false, true]) {
      const student = await makeStudent('SV-' + Number(removeRoundEntries) + Number(removeLinkedTransactions));
      const fund = await call('/classes/' + room._id + '/funds', { method: 'POST', token, body: { name: student.studentCode } });
      const path = '/funds/' + fund._id;
      const download = async () => {
        const book = new Workbook();
        await book.xlsx.load(await call(path + '/export', { token }));
        return book;
      };
      const empty = (await download()).worksheets[0].getCell('C4');
      assert.equal(empty.value, 0);
      assert.equal(empty.font.color.argb, 'FF203846');
      await call(path + '/transactions', { method: 'POST', token, body: {
        type: 'EXPENSE', amount: 500, description: 'An', occurredAt: new Date().toISOString(),
      } });
      const negative = await download();
      assert.equal(negative.worksheets[0].getCell('C4').value, -500);
      assert.equal(negative.worksheets[0].getCell('C4').font.color.argb, 'FFB42D3B');
      assert.equal(negative.worksheets[1].getCell('C2').value, 500);
      assert.equal(negative.worksheets[1].getCell('B2').font.color.argb, 'FFB42D3B');
      for (const name of ['Đợt 1', 'Đợt 2']) await call(path + '/rounds', { method: 'POST', token, body: { name, amount: 1000 } });
      const rounds = await call(path + '/rounds', { token });
      const payment = rounds[0].payments.find(row => row.studentId === student._id);
      await call(path + '/rounds/' + rounds[0]._id + '/payments/' + payment._id, { method: 'POST', token, body: { paid: true } });
      const endpoint = roster + '/' + student._id;
      const body = { removeRoundEntries, removeLinkedTransactions };
      await call(endpoint, { method: 'DELETE', token: outsider, body, status: 403 });
      await call(endpoint, { method: 'DELETE', token, body: { removeRoundEntries: 'false' }, status: 400 });
      if (removeRoundEntries && removeLinkedTransactions) {
        const failOnce = t.mock.method(mongoose.model('Student'), 'deleteOne', () => {
          throw new Error('Simulated interruption after fund cleanup');
        }, { times: 1 });
        await call(endpoint, { method: 'DELETE', token, body, status: 500 });
        failOnce.mock.restore();
        assert.ok((await call(roster, { token })).some(row => row._id === student._id));
      }
      await call(endpoint, { method: 'DELETE', token, body: removeRoundEntries || removeLinkedTransactions ? body : undefined });
      await call(endpoint, { method: 'DELETE', token, body, status: 404 });
      assert.ok(!(await call(roster, { token })).some(row => row._id === student._id));
      const remaining = await call(path + '/rounds', { token });
      assert.equal(remaining.length, 2);
      for (const round of remaining) {
        const original = rounds.find(row => row._id === round._id);
        assert.equal(round.paymentCount, original.paymentCount - Number(removeRoundEntries));
        assert.deepEqual(round.payments.filter(row => row.studentId !== student._id), original.payments.filter(row => row.studentId !== student._id));
        const own = round.payments.find(row => row.studentId === student._id);
        if (removeRoundEntries) assert.equal(own, undefined);
        else assert.equal(own.paid, !removeLinkedTransactions && round._id === rounds[0]._id);
      }
      const dash = await call(path + '/dashboard', { token });
      assert.equal(dash.balance, removeLinkedTransactions ? -500 : 500);
      assert.equal(dash.paidCount, Number(!removeLinkedTransactions && !removeRoundEntries));
      const history = await call(path + '/transactions/history', { token });
      assert.equal(history.items.filter(row => row.action === 'DELETE' && row.before.sourcePaymentId === payment._id).length, Number(removeLinkedTransactions));
    }
  }
});
