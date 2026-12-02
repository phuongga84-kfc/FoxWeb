const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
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

  const password = 'local-testing-123';
  for (const username of ['alpha', 'bravo']) {
    await call('/auth/register', { method: 'POST', body: { username, fullName: username, email: username + '@example.test', password } });
  }
  const login = async name => (await call('/auth/login', { method: 'POST', body: { login: name, password } })).accessToken;
  const token = await login('alpha');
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
  await call('/classes/' + room._id + '/invitations', { method: 'POST', token, body: { identifier: 'bravo' } });
  assert.equal((await call(roster, { token: outsider })).length, 2);
  const profile = await call('/auth/me', { method: 'PATCH', token, body: {
    fullName: 'BCS lớp A', email: 'alpha@example.test', currentPassword: password,
  } });
  assert.equal(profile.fullName, 'BCS lớp A');
  await call('/auth/password', { method: 'PATCH', token, body: {
    currentPassword: password, newPassword: password + '2', confirmPassword: password + '2',
  } });
  await call('/auth/login', { method: 'POST', body: { login: 'alpha', password }, status: 401 });
  await mongoose.connection.db.collection('users').updateOne({ username: 'alpha' }, { $set: { role: 'ADMIN' } });
  const accounts = await call('/admin/accounts/bcs', { token });
  const bravo = accounts.find(user => user.username === 'bravo');
  assert.ok(bravo);
  await call('/classes/' + room._id + '/members/' + bravo.id, { method: 'DELETE', token });
  await call(roster, { token: outsider, status: 403 });
  const report = new Workbook();
  await report.xlsx.load(await call(fundPath + '/export', { token }));
  assert.equal(report.worksheets.length, 3);
});
