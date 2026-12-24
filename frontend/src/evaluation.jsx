import React,{useState} from 'react';
import {ResponsiveContainer,PieChart,Pie,Cell,Tooltip} from 'recharts';
import {Icon,PageHead,Panel,Action,Empty,percent} from './ui';

function MetricCard({label,value,description,accent}){
 return <div className={'evaluation-metric '+accent}><div className="metric-caption">{label}<Icon name="activity" size={17}/></div>
  <strong>{percent(value)}</strong><div className="meter"><i style={{width:percent(value)}}/></div><small>{description}</small>
 </div>;
}
function Matrix({m}){
 return <Panel title="Confusion matrix" subtitle="Predicted status against dataset labels" className="matrix-panel">
  <div className="confusion-grid">
   <span/><span className="axis-label">Flagged</span><span className="axis-label">Unflagged</span>
   <span className="axis-label row-label">Tumor label</span>
   <div className="matrix-cell correct"><strong>{m.tp}</strong><small>True positive</small></div>
   <div className="matrix-cell mismatch"><strong>{m.fn}</strong><small>False negative</small></div>
   <span className="axis-label row-label">No-tumor label</span>
   <div className="matrix-cell mismatch"><strong>{m.fp}</strong><small>False positive</small></div>
   <div className="matrix-cell correct"><strong>{m.tn}</strong><small>True negative</small></div>
  </div>
  <div className="chart-key"><span><i className="key-correct"/> Matching label</span><span><i className="key-mismatch"/> Mismatch</span></div>
 </Panel>;
}
function Split({ev}){
 const colors=['#4f46e5','#0f766e','#dc2626','#64748b'];
 const entries=Object.entries(ev.metadata.counts).map(([label,counts],i)=>({label,n:Object.values(counts).reduce((a,b)=>a+b,0),color:colors[i%colors.length]}));
 const total=entries.reduce((n,x)=>n+x.n,0);
 return <Panel title="Dataset partition" subtitle="Image counts by split" className="split-panel">
  <div className="split-total"><strong>{total.toLocaleString()}</strong><span>total images</span></div>
  <div className="partition-visual"><div className="partition-donut"><ResponsiveContainer width="100%" height={180}><PieChart><Pie data={entries} dataKey="n" nameKey="label" innerRadius={49} outerRadius={72} paddingAngle={2}>{entries.map(x=><Cell key={x.label} fill={x.color}/>)}</Pie><Tooltip formatter={v=>[Number(v).toLocaleString(),'Images']}/></PieChart></ResponsiveContainer></div>
   <div className="partition-legend">{entries.map(x=><div className="partition-row" key={x.label}><span><i style={{background:x.color}}/>{x.label}</span><b>{x.n.toLocaleString()}</b></div>)}</div></div>
 </Panel>;
}
function Predictions({details}){
 const [filter,setFilter]=useState('all'),[page,setPage]=useState(0);
 const rows=details.filter(x=>filter==='all'||filter===(x.flag?(x.label?'tp':'fp'):(x.label?'fn':'tn')));
 const size=20,last=Math.max(0,Math.ceil(rows.length/size)-1),p=Math.min(page,last);
 return <Panel title="Held-out predictions" subtitle="Inspect individual image-level outputs." action={<select aria-label="Prediction filter" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="all">All predictions</option><option value="tp">True positive</option><option value="tn">True negative</option><option value="fp">False positive</option><option value="fn">False negative</option></select>}>
  <div className="table-scroll"><table><thead><tr><th>Image</th><th>Source class</th><th>Prediction</th><th>Score</th></tr></thead><tbody>
   {rows.slice(p*size,(p+1)*size).map(x=><tr key={x.path}><td>{x.path.split('/').pop()}</td><td>{x.source_class}</td><td><span className={'badge '+(x.flag?'amber':'')}>{x.flag?'Flagged':'Unflagged'}</span></td><td>{x.score.toFixed(3)}</td></tr>)}
  </tbody></table></div>
  <div className="pagination"><span>{rows.length} predictions · Page {p+1} of {last+1}</span><div><button disabled={!p} onClick={()=>setPage(p-1)}>Previous</button><button disabled={p>=last} onClick={()=>setPage(p+1)}>Next</button></div></div>
 </Panel>;
}
function Rubric({ev,manual,setManual,check,pending,evidence}){
 const [sample,setSample]=useState(0);
 const es=ev.samples[sample]||ev.samples[0];
 if(!es)return null;
 const mr=manual[es.id]||{};
 const recorded=evidence?.samples?.find(s=>s.id===es.id);
 const rubricKeys=Object.keys(ev.rubric||{});
 function update(patch){setManual(old=>({...old,[es.id]:{...(old[es.id]||{}),...patch}}))}
 const complete=mr.check&&rubricKeys.length>0&&rubricKeys.every(k=>mr.scores?.[k]!=null);
 return <Panel title="Summary review" subtitle={'Rubric '+ev.rubric_version+' · Score each criterion from 0 to 2.'} action={<select aria-label="Held-out summary" value={sample} onChange={e=>setSample(+e.target.value)}>{ev.samples.map((s,i)=><option key={s.id} value={i}>{s.id}</option>)}</select>}>
  <div className="quote-box">{es.summary}</div>
  <div className="rubric-grid"><b>Criterion</b><b>Human</b><b>Local rules</b>
   {Object.entries(ev.rubric).map(([k,v])=><React.Fragment key={k}><div><b>{k.replaceAll('_',' ')}</b><small>{v}</small></div>
    <select aria-label={k+' human score'} value={mr.scores?.[k]??''} onChange={e=>update({scores:{...(mr.scores||{}),[k]:e.target.value===''?null:+e.target.value}})}><option value="">—</option>{[0,1,2].map(n=><option key={n}>{n}</option>)}</select>
    <span>{mr.check?.scores[k]??'—'}</span></React.Fragment>)}
  </div>
  <label className="field-label">Review notes<textarea value={mr.notes||''} onChange={e=>update({notes:e.target.value})}/></label>
  <Action secondary icon="check" disabled={pending} onClick={async()=>{const result=await check(es.id);if(result)update({check:result})}}>Run local checks</Action>
  {complete&&<p className="fine-print">Human / rules agreement {rubricKeys.filter(k=>mr.scores[k]===mr.check.scores[k]).length}/{rubricKeys.length}</p>}
  <p className="fine-print">Rules check template consistency. Independent human review is still required.</p>
  {recorded&&<div className="recorded-review"><b>Recorded LLM review</b><p>{evidence.judge}</p>
   {Object.entries(recorded.scores).map(([k,v])=><div className="info-line" key={k}><span>{k.replaceAll('_',' ')}</span><b>{v}/2</b></div>)}
   <p className="fine-print">{recorded.rationale}</p></div>}
 </Panel>;
}
export function Evaluation({ev,state,retry,exportEvidence,manual,setManual,check,pending,evidence}){
 const [tab,setTab]=useState('Performance');
 if(!ev)return <><PageHead eyebrow="RESEARCH / EVALUATION" title="Model evaluation" description="Measured image-level performance."/><Empty icon="chart" title={state==='loading'?'Loading evaluation':'Evaluation unavailable'} description="A matching evaluation artifact is required." action={<Action secondary onClick={retry}>Retry loading</Action>}/></>;
 const m=ev.metrics;
 return <>
  <PageHead eyebrow="RESEARCH / EVALUATION" title="Model evaluation" description="Explore held-out performance and review evidence." actions={<Action secondary icon="download" onClick={exportEvidence}>Export evidence</Action>}/>
  <div className="evaluation-banner"><Icon name="info" size={18}/><span>Image-level benchmark · Patient-level independence has not been verified.</span></div>
  <div className="evaluation-metrics">
   {[['Precision',m.precision,'Flagged predictions matching labels','cyan'],['Recall',m.recall,'Positive labels identified','violet'],['F1 score',m.f1,'Precision and recall balance','blue'],['Accuracy',m.accuracy,'Correct predictions overall','teal']].map(([label,value,description,accent])=><MetricCard key={label} {...{label,value,description,accent}}/>)}
  </div>
  <div className="analytics-grid"><Matrix m={m}/><Split ev={ev}/></div>
  <Panel title="Performance by source class" subtitle="Accuracy on each held-out image class.">
   <div className="class-chart">{Object.entries(ev.subgroups).map(([name,v])=><div className="class-row" key={name}><b>{name}</b><div className="class-track"><i style={{width:percent(v.accuracy)}}/></div><strong>{percent(v.accuracy)}</strong><small>{v.n} images</small></div>)}</div>
  </Panel>
  <div className="detail-tabs" role="tablist" aria-label="Evaluation details">{['Performance','Predictions','Summary review','Method'].map(t=><button key={t} role="tab" aria-selected={tab===t} className={tab===t?'selected':''} onClick={()=>setTab(t)}>{t==='Performance'?'Evidence overview':t}</button>)}</div>
  {tab==='Performance'&&<Panel title="Evidence overview" subtitle="Benchmark scope"><p>{ev.method}</p><div className="info-line"><span>Test images</span><b>{m.n}</b></div><div className="info-line"><span>Model threshold</span><b>{ev.threshold?.toFixed(2)??'—'}</b></div></Panel>}
  {tab==='Predictions'&&<Predictions details={ev.details}/>}
  {tab==='Summary review'&&ev.samples?.length>0&&<Rubric {...{ev,manual,setManual,check,pending,evidence}}/>}
  {tab==='Method'&&<Panel title="Method and provenance"><p>{ev.method}</p><div className="info-line"><span>Dataset commit</span><b>{(ev.metadata?.commit||'unknown').slice(0,12)}</b></div><p className="fine-print">Class-level results do not establish clinical or demographic fairness.</p></Panel>}
 </>;
}
