import { Trash2 } from 'lucide-react';
import { AsyncButton, LoadingState } from './Loading';
import type { User } from './types';

export default function AdminAccounts({ accounts, loading, onDelete }: { accounts: User[]; loading: boolean; onDelete: (user: User) => Promise<void> }) { return <section className="accounts-panel panel"><div className="section-head"><div><div className="eyebrow">QUẢN TRỊ</div><h2>Tài khoản BCS <span className="count-badge">{accounts.length}</span></h2></div></div><div className="account-list">{loading ? <LoadingState label="Đang tải danh sách tài khoản…" compact/> : accounts.map(account => <div key={account.id} className="account-row"><span className="avatar">{(account.fullName || account.username).slice(0,1).toUpperCase()}</span><span className="account-copy"><b>{account.fullName || account.username}</b><small>{account.username} · {account.email}</small></span><AsyncButton className="row-action remove" onAction={() => onDelete(account)} loadingText="Đang xóa…" aria-label={`Xóa ${account.username}`}><Trash2 size={16}/></AsyncButton></div>)}{!loading && !accounts.length && <p className="muted">Chưa có tài khoản BCS.</p>}</div></section>; }

