import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Pencil, Trash2, Users } from 'lucide-react';
import { fields, type Student } from '../types';
import { AsyncButton } from '../Loading';

const date = new Intl.DateTimeFormat('vi-VN');
function displayValue(student: Student, key: keyof Student) {
  const value = student[key];
  if (!value) return '';
  if (key !== 'dateOfBirth') return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : date.format(parsed);
}
function exportSelection(rows: Student[], columns: typeof fields) {
  const escape = (value: string) => '"' + (/^[\s]*[=+@-]|^[\t\r]/.test(value) ? "'" : '') + value.replaceAll('"','""') + '"';
  const lines = [columns.map(c=>c.label), ...rows.map(row=>columns.map(c=>displayValue(row,c.key)))];
  const url = URL.createObjectURL(new Blob(['\ufeff'+lines.map(line=>line.map(escape).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href=url; link.download='foxlabs-sinh-vien-da-chon.csv'; link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function StudentTable({students,columns,search,onEdit,onDelete,onAdd,onNotice}:{
  students:Student[];columns:typeof fields;search:string;onEdit:(s:Student)=>void;onDelete:(s:Student)=>Promise<void>;onAdd:()=>void;onNotice:(s:string)=>void;
}) {
  const [contact,setContact]=useState('all');
  const [page,setPage]=useState(1);
  const [limit,setLimit]=useState(10);
  const [checked,setChecked]=useState<Set<string>>(new Set());
  const filtered=useMemo(()=>students.filter(s=>contact==='all'||(contact==='email'?!!s.email:!s.email)),[students,contact]);
  const pages=Math.max(1,Math.ceil(filtered.length/limit));
  const current=Math.min(page,pages), start=(current-1)*limit;
  const rows=filtered.slice(start,start+limit);
  const selected=filtered.filter(s=>checked.has(s._id));
  useEffect(()=>{setPage(1);setChecked(new Set())},[search,contact]);
  const toggle=(ids:string[],on:boolean)=>setChecked(prev=>{const next=new Set(prev);ids.forEach(id=>on?next.add(id):next.delete(id));return next});
  const all=rows.length>0 && rows.every(s=>checked.has(s._id));
  return <><div className="table-controls"><label>Lọc liên hệ <select value={contact} onChange={e=>setContact(e.target.value)}><option value="all">Tất cả hồ sơ</option><option value="email">Có email</option><option value="missing">Thiếu email</option></select></label>
  {selected.length>0 && <div className="selection-actions"><span>Đã chọn {selected.length}</span><button className="button outline" onClick={()=>{exportSelection(selected,columns);onNotice('Đã xuất '+selected.length+' hồ sơ đã chọn.')}}><Download size={14}/> Xuất CSV</button><button className="row-action" onClick={()=>setChecked(new Set())}>Bỏ chọn</button></div>}</div>
  {filtered.length ? <div className="table-wrap roster-scroll" role="region" aria-label="Danh sách sinh viên" tabIndex={0}><table className="student-data"><thead><tr><th><input type="checkbox" aria-label="Chọn cả trang" checked={all} ref={el=>{if(el)el.indeterminate=!all && rows.some(s=>checked.has(s._id))}} onChange={e=>toggle(rows.map(s=>s._id),e.target.checked)}/></th>{columns.map(c=><th key={c.key} scope="col">{c.label}</th>)}<th scope="col">Thao tác</th></tr></thead><tbody>{rows.map(s=><tr key={s._id} data-selected={checked.has(s._id)}><td><input type="checkbox" aria-label={'Chọn '+s.fullName} checked={checked.has(s._id)} onChange={e=>toggle([s._id],e.target.checked)}/></td>{columns.map(c=><td key={c.key} className={c.key==='fullName'?'name-cell':''}>{displayValue(s,c.key)||'—'}</td>)}<td><div className="row-tools"><button className="row-action" aria-label={'Sửa '+s.fullName} onClick={()=>onEdit(s)}><Pencil size={15}/></button><AsyncButton className="row-action remove" onAction={()=>onDelete(s)} loadingText="Đang xóa…" aria-label={'Xóa '+s.fullName}><Trash2 size={15}/></AsyncButton></div></td></tr>)}</tbody></table></div>
  : <div className="empty-roster"><Users size={24}/><b>{contact!=='all'||search?'Không tìm thấy hồ sơ phù hợp':'Danh sách đang trống'}</b><p>{contact!=='all'||search?'Thử thay đổi bộ lọc hoặc từ khóa.':'Thêm sinh viên đầu tiên hoặc nhập danh sách từ Excel.'}</p>{!search&&contact==='all'&&<button className="button outline" onClick={onAdd}>Thêm sinh viên</button>}</div>}
  <div className="table-footer pager"><span>{filtered.length?start+1:0}–{Math.min(start+limit,filtered.length)} / {filtered.length} sinh viên</span><label><select aria-label="Số dòng mỗi trang" value={limit} onChange={e=>{setLimit(Number(e.target.value));setPage(1)}}>{[10,25,50].map(n=><option key={n} value={n}>{n} dòng</option>)}</select></label><button className="icon-button" disabled={current===1} aria-label="Trang trước" onClick={()=>setPage(current-1)}><ChevronLeft size={15}/></button><span>Trang {current}/{pages}</span><button className="icon-button" aria-label="Trang sau" disabled={current===pages} onClick={()=>setPage(current+1)}><ChevronRight size={15}/></button></div></>;
}
