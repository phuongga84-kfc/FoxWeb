import React, {useEffect,useRef} from 'react';
import {Orbit} from './Orbit';
import './FoxLabsLearningLab.css';

const foxLogo = new URL('../../../fox-logo.png', import.meta.url).href;
const classroom='https://class.foxlabs.id.vn';
const exam='https://exam.foxlabs.id.vn';
const discord='https://discord.gg/7GNxA4bbA6';
function Fox(){
  return <img src={foxLogo} alt="" width="32" height="32"/>;
}
function Arrow({out=false}:{out?:boolean}){return <span aria-hidden="true" className="arrow">{out?'↗':'→'}</span>}
function Brand(){return <a className="brand inline-flex items-center gap-2" href="#top" aria-label="FoxLabs, về đầu trang"><Fox/>FoxLabs</a>}
const members=[['KA','Khánh An','Giảng viên'],['GM','Gia Minh','Sinh viên'],['HL','Hà Linh','Sinh viên']];
function ExamExample() {
  const [answer, setAnswer] = React.useState<number | null>(null);
  return <div className="sample exam-example">
    <div className="channel"><span>FoxExam / Luyện tập</span><small>MINH HỌA</small></div>
    <div className="sample-body">
      <fieldset>
        <legend>20% của 150 bằng bao nhiêu?</legend>
        <div className="exam-options">
          {[15, 30, 45].map(value => <label key={value}>
            <input type="radio" name="exam-example" checked={answer === value} onChange={() => setAnswer(value)}/>
            {value}
          </label>)}
        </div>
      </fieldset>
      <p aria-live="polite">{answer === null ? 'Chọn một đáp án để xem lời giải.' : answer === 30 ? 'Chính xác! 20% là một phần năm, nên 150 ÷ 5 = 30.' : 'Chưa đúng. 20% là một phần năm. Hãy lấy 150 chia cho 5 rồi chọn lại.'}</p>
    </div>
  </div>;
}
export function FoxLabsLearningLab(){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!root.current || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('revealed');observer.unobserve(entry.target)}
    }),{threshold:.08});
    root.current.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
    return ()=>observer.disconnect();
  },[]);
  return <div className="fox-site" id="top" ref={root}>
    <header className="site-header"><div className="shell flex items-center justify-between"><Brand/><nav className="mainnav flex items-center" aria-label="Điều hướng chính"><a href="#products">Sản phẩm</a><a href="#foxclass">FoxClass</a><a href="#foxai">FoxAI</a><a href="#foxexam">FoxExam</a></nav></div></header>
    <main><section className="hero"><div className="mesh-bg"/><div className="particles" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{left:(i*37%100)+'%',top:(i*23%100)+'%',animationDelay:-(i%8)+'s'}}/>)}</div>
    <div className="shell hero-inner"><div className="hero-copy"><div className="eyebrow"><i/> FoxLabs / LEARNING LAB</div>
    <h1>Lớp học số.<br/><span>Kết nối thật.</span></h1>
    <p>Quản lý lớp cùng FoxClass, hỏi FoxAI trên Discord và luyện tập với FoxExam.</p>
    <div className="actions flex flex-wrap items-center gap-3"><a className="primary" href="#products">Khám phá sản phẩm <Arrow/></a><a className="secondary" href={discord}>Mở Discord <Arrow out/></a></div></div><Orbit/></div></section>
    <section className="shell products" id="products" aria-labelledby="products-title"><div className="kicker"><i/> HỆ SINH THÁI</div><div className="section-title"><h2 id="products-title">Sản phẩm FoxLabs<span>.</span></h2><div className="section-rule"/></div>
    <div className="bento grid"><article id="foxclass" className="product-card student reveal"><div id="student-space" className="card-meta"><span className="product-icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5m4-3v7"/></svg></span>QUẢN LÝ LỚP HỌC</div>
    <h3>FoxClass</h3><p>Xem danh sách thành viên, giảng viên và thông tin lớp học trong cùng một không gian.</p>
    <a className="text-link" href={classroom}>Mở FoxClass <Arrow out/></a>
    <div className="sample" aria-label="Lớp học minh họa"><div className="sample-bar"><span className="dots">● ● ●</span><span>FoxClass / lớp học</span></div><div className="sample-body"><small>LỚP HỌC MINH HỌA</small><h4>Lớp Thiết kế số</h4>{members.map(([initial,name,role],i)=><div className="person" key={initial}><b className={'avatar a'+i}>{initial}</b><strong>{name}</strong><span>{role}</span></div>)}</div></div>
    </article><article id="foxai" className="product-card ai reveal"><div className="card-meta"><span className="product-icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16v12h-9l-5 3v-3H4zM8 11h2m4 0h2"/></svg></span>TRỢ LÝ DISCORD</div><h3>FoxAI</h3><p>Nhắc @FoxAI để tra cứu thông tin lớp, hỏi tiếp trong hội thoại hoặc nộp quỹ lớp.</p><a className="text-link" href={discord}>Tham gia Discord <Arrow out/></a>
    <div className="chat-example"><div className="channel"># sinh-hoạt-lớp <small>MINH HỌA</small></div><div className="msg"><b className="avatar a1">GM</b><div><strong>Gia Minh</strong><p><em>@FoxAI</em> Lớp mình có mấy thành viên?</p></div></div><div className="msg"><b className="avatar bot"><Fox/></b><div><strong>FoxAI</strong><p>Lớp Thiết kế số có 1 giảng viên và 2 sinh viên.</p></div></div></div>
    </article>
    <article id="foxexam" className="product-card exam reveal">
      <div>
        <div className="card-meta"><span className="product-icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 3H5v18h14V8zm0 0v5h5M8 14l2 2 5-5"/></svg></span>THI TRỰC TUYẾN</div>
        <h3>FoxExam</h3>
        <p>Giáo viên soạn đề từ Word và giao bài cho lớp. Học sinh làm bài kiểm tra, luyện lại câu sai và xem kết quả.</p>
        <a className="text-link" href={exam}>Mở FoxExam <Arrow out/></a>
      </div>
      <ExamExample/>
    </article></div></section></main><footer><div className="shell flex items-center justify-between"><Brand/><a className="back" href="#top">Về đầu trang ↑</a></div></footer></div>;
}
