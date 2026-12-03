import { ArrowDownLeft, ArrowRight, ArrowUpRight, Wallet } from 'lucide-react';
import './fund-overview.css';

type Summary = {
  income: number; expense: number; balance: number;
  expectedContributions: number; paidContributions: number; unpaidContributions: number;
  paidCount: number; peopleCount: number;
};
type Props = { summary: Summary; onTransactions: () => void; onRounds: () => void };
const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const money = (value: number) => currency.format(value);

export function FundOverview({ summary, onTransactions, onRounds }: Props) {
  const { income, expense, balance, expectedContributions, paidContributions, unpaidContributions, paidCount, peopleCount } = summary;
  const percent = expectedContributions > 0 ? Math.min(100, Math.max(0, paidContributions / expectedContributions * 100)) : 0;
  const flows = [
    { label: 'Tổng thu', value: income, tone: 'in', icon: ArrowDownLeft },
    { label: 'Tổng chi', value: expense, tone: 'out', icon: ArrowUpRight },
  ];
  const largest = Math.max(income, expense, 1);
  return <section className="fund-overview" aria-label="Tổng quan tài chính">
    <div className="fo-metrics">
      <article className="fo-balance"><Wallet size={22}/><h3>Số dư hiện tại</h3><strong>{money(balance)}</strong></article>
      {flows.map(({label,value,tone,icon:Icon}) => <article className="fo-tile" key={tone}>
        <span className={'fo-icon '+tone}><Icon size={19}/></span><h3>{label}</h3><strong>{money(value)}</strong>
      </article>)}
    </div>
    <div className="fo-analysis">
      <section className="fo-panel"><h3>Dòng tiền của quỹ</h3><p>So sánh tổng thu và tổng chi từ khi lập quỹ.</p>
        <div className="fo-bars">{flows.map(({label,value,tone})=><div key={tone}>
          <div className="fo-bar-label"><span>{label}</span><b>{money(value)}</b></div>
          <div className="fo-track" aria-hidden="true"><i className={tone} style={{width:(value/largest*100)+'%'}}/></div>
        </div>)}</div>
        <button onClick={onTransactions}>Xem giao dịch <ArrowRight size={15}/></button>
      </section>
      <section className="fo-panel"><h3>Tiến độ đóng quỹ</h3><p>{peopleCount ? paidCount+' / '+peopleCount+' lượt đã đóng qua các đợt.' : 'Chưa có lượt đóng quỹ.'}</p>
        <div className="fo-progress"><div className="fo-ring" style={{background:`conic-gradient(#168cbf ${percent}%, var(--fo-track) 0)`}}><b>{expectedContributions ? Math.round(percent)+'%' : '—'}</b></div>
        <dl>{[['Cần đóng',expectedContributions],['Đã thu',paidContributions],['Còn thiếu',unpaidContributions]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(Number(value))}</dd></div>)}</dl></div>
        <button onClick={onRounds}>Xem đợt đóng quỹ <ArrowRight size={15}/></button>
      </section>
    </div>
  </section>;
}
