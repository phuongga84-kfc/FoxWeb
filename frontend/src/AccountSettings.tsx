import { useState } from 'react';
import { api } from './api';
import { Spinner } from './Loading';
import type { Session, User } from './types';

export default function AccountSettings({ session, token, onUpdated, onError }: { session: Session; token: string; onUpdated: (user: User) => void; onError: (error: unknown) => void }) {
  const [profileBusy, setProfileBusy] = useState(false); const [passwordBusy, setPasswordBusy] = useState(false); const [message, setMessage] = useState('');
  async function updateProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProfileBusy(true); const element = event.currentTarget; const form = new FormData(element);
    try { const user = await api<User>('/auth/me', token, { method: 'PATCH', body: JSON.stringify(Object.fromEntries(form)) }); onUpdated({ ...session.user, ...user }); setMessage('Đã cập nhật họ tên và email.'); element.reset(); }
    catch (error) { onError(error); } finally { setProfileBusy(false); }
  }
  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordBusy(true); const element = event.currentTarget; const form = new FormData(element);
    try { await api('/auth/password', token, { method: 'PATCH', body: JSON.stringify(Object.fromEntries(form)) }); setMessage('Đã đổi mật khẩu.'); element.reset(); }
    catch (error) { onError(error); } finally { setPasswordBusy(false); }
  }
  return <div className="account-settings">
    <form className="panel settings-card" onSubmit={updateProfile}><div className="settings-heading"><h2>Thông tin tài khoản</h2><p>Cập nhật họ tên hoặc email đăng nhập.</p></div><label>Họ tên<input name="fullName" required minLength={1} maxLength={160} defaultValue={session.user.fullName || ''}/></label><label>Email<input name="email" type="email" required defaultValue={session.user.email}/></label><label>Xác nhận bằng mật khẩu hiện tại<input name="currentPassword" type="password" required autoComplete="current-password"/></label><div className="dialog-actions"><button className="button primary" disabled={profileBusy}>{profileBusy && <Spinner/>}{profileBusy ? 'Đang lưu…' : 'Lưu thông tin'}</button></div></form>
    <form className="panel settings-card" onSubmit={changePassword}><div className="settings-heading"><h2>Đổi mật khẩu</h2><p>Mật khẩu mới cần có ít nhất 10 ký tự.</p></div><label>Mật khẩu hiện tại<input name="currentPassword" type="password" required autoComplete="current-password"/></label><label>Mật khẩu mới<input name="newPassword" type="password" required minLength={10} maxLength={128} autoComplete="new-password"/></label><label>Xác nhận mật khẩu mới<input name="confirmPassword" type="password" required minLength={10} maxLength={128} autoComplete="new-password"/></label><div className="dialog-actions"><button className="button primary" disabled={passwordBusy}>{passwordBusy && <Spinner/>}{passwordBusy ? 'Đang đổi…' : 'Đổi mật khẩu'}</button></div></form>
    {message && <p className="settings-message">{message}</p>}
  </div>;
}

