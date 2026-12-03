import React from 'react';

type Point = [number, number, number];
const unit = (v: Point): Point => {
  const length = Math.hypot(...v);
  return v.map(n => n / length) as Point;
};
const cross = (a: Point,b: Point): Point => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function spine(t: number): Point {
  const r = 1.12 + .53*Math.cos(3*t);
  return [r*Math.cos(2*t),r*Math.sin(2*t),.69*Math.sin(3*t)];
}
function surface(t: number, angle: number): Point {
  const p = spine(t), q = spine(t+.001);
  const tangent = unit(q.map((n,i)=>n-p[i]) as Point);
  const a = unit(cross(tangent,[0,0,1])), b = cross(tangent,a);
  const [x,y,z] = p.map((n,i)=>n+.306*(Math.cos(angle)*a[i]+Math.sin(angle)*b[i]));
  const yy = y*.86-z*.51;
  return [x*.94-yy*.34, x*.34+yy*.94,y*.51+z*.86];
}
function sculpt() {
  const faces: {depth: number; path: string; color: string}[] = [];
  const segments=150, sides=32, tau=2*Math.PI;
  const points=Array.from({length:segments},(_,i)=>Array.from({length:sides},(_,j)=>surface(i*tau/segments,j*tau/sides)));
  for(let i=0;i<segments;i++) for(let j=0;j<sides;j++){
    const k=(i+1)%segments, l=(j+1)%sides;
    const corners=[points[i][j],points[k][j],points[k][l],points[i][l]];
    const [p,q,,r]=corners;
    const n=unit(cross(q.map((v,a)=>v-p[a]) as Point,r.map((v,a)=>v-p[a]) as Point));
    const light=Math.abs(n[0]*-.34+n[1]*-.76+n[2]*.55);
    const shine=Math.pow(light,6);
    const blend=Math.max(0,Math.min(1,.45+p[0]*.29-p[1]*.23));
    const hue=165+112*blend;
    const color='hsl('+hue.toFixed(0)+' 81% '+(18+light*34+shine*35).toFixed(0)+'%)';
    faces.push({depth:corners.reduce((s,v)=>s+v[2],0), path:corners.map(v=>(250+v[0]*105).toFixed(1)+','+(213+v[1]*102).toFixed(1)).join(' '),color});
  }
  return faces.sort((a,b)=>a.depth-b.depth).map(f=>'<polygon points="'+f.path+'" fill="'+f.color+'" stroke="'+f.color+'" stroke-width=".6"/>').join('');
}
const mesh=sculpt();
export function Orbit(){
  return <div className="orbital" aria-hidden="true">
    <div className="orbit-grid"/><div className="halo"/>
    <svg viewBox="0 0 500 430" className="orbit-lines"><g fill="none" stroke="currentColor"><ellipse cx="250" cy="220" rx="223" ry="135" transform="rotate(-29 250 220)" strokeDasharray="3 6"/><ellipse cx="250" cy="220" rx="231" ry="92" transform="rotate(24 250 220)"/></g><g fill="#a4ffe5"><circle cx="64" cy="130" r="3"/><circle cx="451" cy="313" r="2.4"/></g></svg>
    <svg className="sculpture" viewBox="0 0 500 430" dangerouslySetInnerHTML={{__html:mesh}}/>
    <span className="diagram-label dl1">FIG. 01 / NEXUS</span><span className="diagram-label dl2">X · Y · Z</span>
  </div>;
}
