import { ArrowUpRight, BookOpen, GraduationCap, Layers3, Plus, UsersRound, Wallet } from 'lucide-react';
import './overview.css';

export type ClassSummary = { id: string; name: string; count: number };
type Props = { classes: ClassSummary[]; officers: number; name: string; onRoster: (id?: string) => void; onCreate: () => void; onFunds: () => void };

function BookIllustration() {
  return <svg className="book-art" viewBox="0 0 360 166" fill="none" aria-hidden="true">
    <defs><pattern id="book-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#8dcaff" opacity=".16"/></pattern></defs>
    <rect width="360" height="166" fill="url(#book-grid)"/>
    <g strokeLinejoin="round" strokeWidth="1.6">{[30,16,0].map((y,i)=><g key={y} transform={'translate(0 '+y+')'}>
      <path d="M65 80 172 32 262 70 154 123Z" fill={['#1556af','#287bd1','#62beff'][i]} stroke="#9adeff"/>
      <path d="m65 80 89 43 108-53v7l-108 53-89-43Z" fill="#174480" stroke="#8ad6fd"/>
      <path d="m81 79 90-40 73 31-91 44Z" stroke="#c9f0ff" opacity=".65"/>
    </g>)}</g><path d="m119 65 38 17 58-26M137 57l37 16m-25-22 38 17" stroke="#e1f8ff" strokeWidth="2"/>
    <g stroke="#6acdfd"><path d="M45 37h29l28 13M275 107h28v18"/><circle cx="43" cy="37" r="3"/><circle cx="303" cy="128" r="3"/></g>
  </svg>;
}

export function Overview({ classes, officers, name, onRoster, onCreate, onFunds }: Props) {
  const sorted = [...classes].sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'vi'));
  const total = classes.reduce((sum,item)=>sum+item.count,0);
  const metrics = [
    {name:'Tổng sinh viên', value:total, icon:GraduationCap, tone:'blue'},
    {name:'Lớp học', value:classes.length, icon:BookOpen, tone:'cyan'},
    {name:'Ban cán sự', value:officers, icon:UsersRound, tone:'violet'}
  ];
  return <section className="overview" aria-label="Tổng quan quản lý">
    <div className="overview-hero"><div><span className="ov-kicker"><Layers3 size={14}/> STUDENT MANAGEMENT</span><h2>Xin chào, {name}.</h2><p>Theo dõi sĩ số và quản lý các lớp học của bạn.</p><button onClick={()=>onRoster()}>Danh sách sinh viên <ArrowUpRight size={15}/></button></div><BookIllustration/></div>
    <div className="overview-metrics">{metrics.map(({name,value,icon:Icon,tone})=><article className="ov-card ov-metric" key={name}><div className={'ov-icon '+tone}><Icon size={21}/></div><div><span>{name}</span><strong>{value.toLocaleString('vi-VN')}</strong></div></article>)}</div>
    <div className="overview-detail"><section className="ov-card chart-card"><header><h3>Sĩ số theo lớp</h3><span>Đơn vị: sinh viên</span></header>
    {sorted.length ? <><p>{sorted.length>6?'6 lớp có sĩ số cao nhất':'Số sinh viên trong từng lớp'}</p><div className="ov-chart">{sorted.slice(0,6).map(c=><button key={c.id} title={'Xem lớp '+c.name} onClick={()=>onRoster(c.id)}><span>{c.name}</span><i><b style={{width:(100*c.count/(sorted[0].count || 1))+'%'}}/></i><strong>{c.count}</strong></button>)}</div></> : <p className="ov-empty">Tạo lớp học đầu tiên để xem biểu đồ sĩ số.</p>}</section>
    <section className="ov-card quick-card"><h3>Thao tác nhanh</h3>{[{label:'Tạo lớp học',detail:'Thiết lập lớp mới',icon:Plus,action:onCreate},{label:'Quản lý sinh viên',detail:'Tra cứu và cập nhật hồ sơ',icon:GraduationCap,action:()=>onRoster()},{label:'Quỹ lớp',detail:'Xem thu chi và đóng góp',icon:Wallet,action:onFunds}].map(({label,detail,icon:Icon,action})=><button key={label} onClick={action}><i><Icon size={17}/></i><span><b>{label}</b><small>{detail}</small></span><ArrowUpRight size={15}/></button>)}</section></div>
  </section>;
}
