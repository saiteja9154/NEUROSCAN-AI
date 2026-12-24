import React from 'react';
import {Activity,ArrowRight,BarChart3,Check,Clock,Download,Eye,FileText,Grid2X2,Info,Layers,Menu,ScanLine,Upload, X} from 'lucide-react';

export const destinations=[
 ['overview','Overview','grid'],['upload','Upload MRI','upload'],
 ['viewer','MRI viewer','scan'],['results','Analysis results','report'],
 ['evaluation','Evaluation','chart'],['history','Scan history','clock'],
 ['responsible','Responsible AI','info']
];
const iconComponents={grid:Grid2X2,upload:Upload,scan:ScanLine,report:FileText,chart:BarChart3,clock:Clock,info:Info,arrow:ArrowRight,download:Download,layers:Layers,check:Check,activity:Activity,menu:Menu,close:X,eye:Eye};
export function Icon({name,size=20,...props}){
 const Component=iconComponents[name]||Info;
 return <Component size={size} strokeWidth={1.8} aria-hidden="true" {...props}/>;
}
export function Brand(){
 return <div className="brand-lockup"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none"><path d="M7 27V9l11 18V9M23 11h7m-3.5-3.5v7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span><b>NeuroScan</b><small>RESEARCH STUDIO</small></span></div>;
}
export function PageHead({eyebrow,title,description,actions}){
 return <div className="page-head"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{actions&&<div className="head-actions">{actions}</div>}</div>;
}
const panelIcons={
 'Session status':'layers','Select files':'upload','Review settings':'check',
 'Image assessment':'activity','Image filmstrip':'layers','Review summary':'report',
 'Image review queue':'scan','Independent review':'check','Session scans':'clock',
 'Intended use':'info','Model limitations':'info','Data handling':'layers',
 'Evaluation scope':'chart','Confusion matrix':'grid','Dataset partition':'layers',
 'Performance by source class':'chart','Held-out predictions':'report',
 'Summary review':'check','Evidence overview':'chart','Method and provenance':'info'
};
export function Panel({title,subtitle,action,children,className=''}){
 return <section className={'panel '+className}>{title&&<div className="panel-head">
  <div className="panel-heading"><span className="panel-symbol"><Icon name={panelIcons[title]||'layers'} size={19}/></span>
   <div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>
  </div>{action}
 </div>}{children}</section>;
}
export function Action({children,icon,secondary=false,...props}){
 return <button className={secondary?'button secondary':'button primary'} {...props}>{icon&&<Icon name={icon} size={17}/ >}{children}</button>;
}
export function Empty({title,description,action,icon='scan'}){
 return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={25}/></span><h2>{title}</h2><p>{description}</p>{action}</div>;
}
export function Metric({label,value,detail,icon,tone='blue'}){
 return <div className={'metric '+tone}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon||'activity'} size={17}/></span></div><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>;
}
export const percent=x=>x==null?'—':(x*100).toFixed(1)+'%';
export function SignalArt(){
 const outline=(r,phase=0)=>{
  const pts=Array.from({length:101},(_,i)=>{
   const a=i*Math.PI*2/100;
   const ripple=1+.045*Math.cos(6*a+phase)+.023*Math.cos(11*a);
   return (i?'L':'M')+(160+Math.cos(a)*r*1.23*ripple).toFixed(1)+' '+(99+Math.sin(a)*r*.8*ripple).toFixed(1);
  });
  return pts.join(' ')+'Z';
 };
 return <svg className="signal-art" viewBox="0 0 380 265" aria-hidden="true">
  <defs>
   <linearGradient id="slice-ink" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c4fcf0"/><stop offset=".48" stopColor="#72cce7"/><stop offset="1" stopColor="#8b81fc"/></linearGradient>
   <radialGradient id="slice-fill"><stop stopColor="#668ed2" stopOpacity=".25"/><stop offset="1" stopColor="#5c65cd" stopOpacity=".04"/></radialGradient>
   <pattern id="scan-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#9caeff" strokeOpacity=".14"/></pattern>
  </defs>
  <rect width="380" height="265" fill="url(#scan-grid)"/>
  <g transform="translate(15 12) rotate(-12 160 99)">
   {Array.from({length:7},(_,j)=>{
    const layer=6-j;
    return <g key={layer} transform={'translate('+(layer*2)+' '+(layer*8)+')'} opacity={1-layer*.09}>
     <path d={outline(91,layer*.08)} fill="url(#slice-fill)" stroke="url(#slice-ink)" strokeWidth="1.4"/>
     {Array.from({length:14},(_,i)=><path key={i} d={outline(16+i*5.4,layer*.08)} fill="none" stroke="url(#slice-ink)" strokeWidth=".85" opacity=".7"/>)}
     <path d="M160 46c-10 17-8 34 0 48s8 27 0 48m-6-57c-16-14-29-8-36 2m48-2c16-14 29-8 36 2" fill="none" stroke="#b0e9f7" strokeWidth="1.4"/>
    </g>;
   })}
  </g>
  <g fill="none" stroke="#a8c4ff" strokeWidth="1" opacity=".65"><path d="M15 35v-12h14m322 0h14v12M15 224v12h14m322 0h14v-12"/><path d="M285 51h45l15-15" strokeDasharray="3 4"/></g>
  <circle cx="285" cy="51" r="4" fill="#a9ffe2"/><circle cx="285" cy="51" r="9" fill="none" stroke="#a9ffe2" opacity=".45"/>
 </svg>;
}
