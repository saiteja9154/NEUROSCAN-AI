import React,{useEffect,useRef,useState} from 'react';
import {AnimatePresence,LazyMotion,m,domAnimation,useReducedMotion} from 'motion/react';
import {createRoot} from 'react-dom/client';
import {Brand,Icon,Action,Panel,PageHead,Empty,destinations} from './ui';
import {Overview,Upload,Viewer,Results} from './pages';
import {Evaluation} from './evaluation';
import './styles.css';
import {downloadReviewPdf} from './report-pdf';
import {loadHistoryProofs,saveHistoryProof,removeHistoryProofs} from './history-proof';

async function request(path,options){
 let response;
 try{response=await fetch('/api/'+path,options)}catch{throw Error('Cannot reach NeuroScan. Start the local application and retry.')}
 let data;
 try{data=await response.json()}catch{throw Error(response.ok?'Unexpected server response. Restart NeuroScan and refresh.':'Request failed ('+response.status+').')}
 if(!response.ok)throw Error(typeof data?.detail==='string'?data.detail:'Request failed ('+response.status+').');
 return data;
}
function download(name,data){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function route(){
 const key=window.location.hash.slice(1);
 const legacy={'upload-mri':'upload','mri-viewer':'viewer','analysis-results':'results','scan-history':'history','responsible-ai':'responsible'};
 return destinations.some(d=>d[0]===key)?key:legacy[key]||'overview';
}
function Confirm({item,close}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;if(item&&!el.open)el.showModal();if(!item&&el.open)el.close()},[item]);
 return <dialog ref={ref} className="confirm-modal" onCancel={close}>{item&&<>
  <h2>{item.title}</h2><p>These scans will be removed from the current session.</p>
  <div className="modal-actions"><Action secondary onClick={close}>Cancel</Action><button className="button danger" onClick={()=>{close();item.run()}}>Remove</button></div>
 </>}</dialog>;
}
function HistoryTable({scans,proofs,pending,selectScan,requestRemove}){
 const [query,setQuery]=useState(''),[session,setSession]=useState('all'),[sort,setSort]=useState('soonest'),[page,setPage]=useState(0);
 const rows=[...scans.map(s=>({id:s.id,type:'current',source:s.source,summary:s.summary,reviewed:s.reviewed,total:s.facts.total,analyzed:s.facts.analyzed,flagged:s.facts.flagged,expires:proofs.find(p=>p.id===s.id)?.expiresAt||Date.now()+86400000,scan:s})),...proofs.filter(p=>!scans.some(s=>s.id===p.id)).map(p=>({id:p.id,type:'previous',source:p.source,summary:p.summary,reviewed:p.reviewed,total:p.total,analyzed:p.analyzed,flagged:p.flagged,expires:p.expiresAt,proof:p}))];
 const filtered=rows.filter(r=>(session==='all'||r.type===session)&&(!query||`${r.source} ${r.summary}`.toLowerCase().includes(query.trim().toLowerCase()))).sort((a,b)=>sort==='name'?a.source.localeCompare(b.source):sort==='flagged'?b.flagged-a.flagged:sort==='latest'?b.expires-a.expires:a.expires-b.expires);
 const size=8,last=Math.max(0,Math.ceil(filtered.length/size)-1),p=Math.min(page,last);
 return <Panel title="Scan history" subtitle="Current and previous session summaries · automatically expire after 24 hours">
  <div className="history-tools"><label className="history-search">Search scans<input type="search" value={query} placeholder="Scan name or summary" onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label><label>Session<select value={session} onChange={e=>{setSession(e.target.value);setPage(0)}}><option value="all">All sessions</option><option value="current">Current</option><option value="previous">Previous</option></select></label><label>Sort<select value={sort} onChange={e=>{setSort(e.target.value);setPage(0)}}><option value="soonest">Expires soonest</option><option value="latest">Expires latest</option><option value="name">Scan name</option><option value="flagged">Flagged count</option></select></label></div>
  {filtered.length?<><div className="table-scroll"><table><thead><tr><th>Scan</th><th>Session</th><th>Status</th><th>Summary</th><th>Images</th><th>Flagged</th><th>Expires</th><th>Actions</th></tr></thead><tbody>
   {filtered.slice(p*size,(p+1)*size).map(r=><tr key={r.type+'-'+r.id}><td>{r.source}</td><td><span className="badge">{r.type==='current'?'Current session':'Previous session'}</span></td><td>{r.reviewed?'Reviewed':r.type==='current'?(r.analyzed?'Analyzed':'Viewer only'):'Saved summary'}</td><td className="history-proof-summary">{r.summary||'No summary available'}</td><td>{r.total} / {r.analyzed}</td><td>{r.flagged}{r.proof?.flaggedIndices?.length>0&&<small> · images {r.proof.flaggedIndices.join(', ')}</small>}</td><td>{new Date(r.expires).toLocaleString()}</td><td><div className="table-actions">{r.scan&&<button onClick={()=>selectScan(r.scan)}>Open</button>}<button disabled={pending} onClick={()=>requestRemove(r.id)}>Remove</button></div></td></tr>)}
  </tbody></table></div><div className="pagination"><span>{filtered.length} saved scans · Page {p+1} of {last+1}</span><div><button disabled={!p} onClick={()=>setPage(p-1)}>Previous</button><button disabled={p>=last} onClick={()=>setPage(p+1)}>Next</button></div></div></>:<p className="history-empty">No scans match those filters.</p>}
  <p className="fine-print">History keeps summary and counts only. MRI images and full slice data are not saved.</p>
 </Panel>;
}
function App(){
 const prefersReducedMotion=useReducedMotion();
 const [collapsed,setCollapsed]=useState(()=>window.matchMedia('(max-width: 760px)').matches);
 const [page,setPage]=useState(route),[status,setStatus]=useState(null),[connection,setConnection]=useState('loading');
 const [examples,setExamples]=useState([]);
 const [ev,setEv]=useState(null),[evaluationState,setEvaluationState]=useState('loading'),[manual,setManual]=useState({}),[evidence,setEvidence]=useState(null);
 const [proofs,setProofs]=useState(()=>loadHistoryProofs());
 const [scans,setScans]=useState([]),[selected,setSelected]=useState(null),[index,setIndex]=useState(0),[heat,setHeat]=useState(null),[explaining,setExplaining]=useState(false),[explainError,setExplainError]=useState('');
 const [files,setFiles]=useState([]),[approved,setApproved]=useState(false),[viewOnly,setViewOnly]=useState(false),[pending,setPending]=useState(false);
 const [notes,setNotes]=useState(''),[reviewed,setReviewed]=useState(false),[notice,setNotice]=useState(''),[dialog,setDialog]=useState(null);
 const cursor=useRef({});cursor.current={selected,index};
 const current=scans.find(s=>s.id===selected);
 function connect(){
  setConnection('loading');
  request('status').then(s=>{setStatus(s);setConnection('ready')}).catch(()=>setConnection('offline'));
 }
 function loadEvaluation(){
  setEvaluationState('loading');
  request('evaluation').then(x=>{setEv(x.evaluation);setEvaluationState(x.evaluation?'ready':'unavailable')}).catch(()=>setEvaluationState('error'));
 }
 useEffect(()=>{connect();loadEvaluation();request('examples').then(setExamples).catch(()=>{});request('summary-evidence').then(x=>setEvidence(x.evidence)).catch(()=>{})},[]);
 useEffect(()=>{const timer=setInterval(()=>setProofs(loadHistoryProofs()),60000);const refresh=()=>setProofs(loadHistoryProofs());window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}},[]);
 useEffect(()=>{
  const pop=()=>{setPage(route());setNotice('');window.scrollTo(0,0)};
  window.addEventListener('popstate',pop);return ()=>window.removeEventListener('popstate',pop);
 },[]);
 function go(dest,i){
  if(dest==='viewer'&&Number.isInteger(i)){const max=Math.max(0,(current?.slices?.length||1)-1);setIndex(Math.max(0,Math.min(max,i)));setHeat(null);setExplainError('')}
  if(dest==='upload'&&page!=='upload'){setFiles([]);setApproved(false);setViewOnly(false)}
  if(dest==='evaluation'&&evaluationState!=='ready')loadEvaluation();
  if(dest!==page)window.history.pushState(null,'','#'+dest);
  setPage(dest);setNotice('');window.scrollTo(0,0);
 }
 function selectScan(s,dest='viewer'){
  setSelected(s.id);setIndex(0);setHeat(null);setExplainError('');setNotes(s.notes||'');setReviewed(!!s.reviewed);go(dest);
 }
 function choose(list){
  const incoming=Array.from(list||[]);
  if(incoming.some(f=>!/\.(jpe?g|png|bmp|tiff?|nii|nii\.gz|dcm)$/i.test(f.name))){setNotice('Unsupported file type. Choose an MRI image, NIfTI or DICOM file.');return}
  const next=[...files];for(const f of incoming)if(!next.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified))next.push(f);
  if(next.length>256||next.reduce((n,f)=>n+f.size,0)>64*1024*1024){setNotice('Choose at most 256 files totaling 64 MiB.');return}
  setFiles(next);setNotice('');
 }
 async function openExample(id){
  if(pending)return;
  setPending(true);setNotice('');
  try{
   const s=await request('examples/'+encodeURIComponent(id),{method:'POST'});
   setScans(old=>[...old,s].slice(-4));setProofs(saveHistoryProof(s));selectScan(s,'viewer');
  }catch(e){setNotice(e.message)}finally{setPending(false)}
 }
 async function upload(){
  if(!files.length||!approved||pending)return;
  const body=new FormData();files.forEach(f=>body.append('files',f));body.append('approved','true');body.append('view_only',String(viewOnly));
  setPending(true);setNotice('');
  try{
   const s=await request('scans',{method:'POST',body});
   setScans(old=>[...old,s].slice(-4));setProofs(saveHistoryProof(s));selectScan(s,viewOnly?'viewer':'results');
  }catch(e){setNotice(e.message)}finally{setPending(false)}
 }
 function step(i){if(!current)return;setIndex(Math.max(0,Math.min(current.slices.length-1,i)));setHeat(null);setExplainError('')}
 async function explain(){
  setExplainError('');if(heat){setHeat(null);return}
  const id=selected,i=index;setExplaining(true);
  try{const h=await request('scans/'+id+'/explain/'+(i+1),{method:'POST'});if(cursor.current.selected===id&&cursor.current.index===i)setHeat(h.heat)}
  catch(e){setExplainError(e.message+' Reload the scan if the session expired.')}finally{setExplaining(false)}
 }
 function saveReview(){if(!current)return;const updated={...current,notes,reviewed};setScans(old=>old.map(s=>s.id===selected?updated:s));setProofs(saveHistoryProof(updated));setNotice('Session review saved.')}
 function exportReport(){
  if(!current)return;
  download('NeuroScan-review.json',{scan:current.source,model_id:current.model_id,threshold:current.threshold,facts:current.facts,summary:current.summary,images:current.slices.map(({image,...r})=>r),human_review:{notes,reviewed},disclaimer:current.disclaimer});
 }
 async function check(id){
  setPending(true);setNotice('');
  try{return await request('check-summary/'+id,{method:'POST'})}catch(e){setNotice(e.message);return null}finally{setPending(false)}
 }
 async function remove(ids){
  setPending(true);setNotice('');
  try{
   await Promise.all(ids.map(id=>request('scans/'+id,{method:'DELETE'}).catch(()=>null)));
   setScans(old=>old.filter(s=>!ids.includes(s.id)));setProofs(removeHistoryProofs(ids));
   if(ids.includes(selected)){setSelected(null);setIndex(0);setHeat(null);setExplainError('');setNotes('');setReviewed(false)}
  }catch(e){setNotice(e.message)}finally{setPending(false)}
 }
 return <div className={"app-frame sidebar-layout"+(collapsed?" sidebar-collapsed":"")}>
  <a href="#main-content" className="skip-link" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>Skip to content</a>
  <header className="app-header"><div className="header-inner">
   <div className="sidebar-top"><button className="brand-button" onClick={()=>go('overview')} aria-label="NeuroScan overview"><Brand/></button>
    <button className="sidebar-toggle" aria-label={collapsed?"Expand sidebar":"Collapse sidebar"} title={collapsed?"Expand sidebar":"Collapse sidebar"} aria-expanded={!collapsed} aria-controls="studio-navigation" onClick={()=>setCollapsed(!collapsed)}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path d={collapsed?"m13 9 3 3-3 3":"m16 9-3 3 3 3"}/></svg></button></div>
   <nav id="studio-navigation" className="main-nav" aria-label="Main navigation">
    {destinations.map(([key,name,icon])=><button key={key} title={name} aria-label={name} className={page===key?'nav-selected':''} aria-current={page===key?'page':undefined} onClick={()=>go(key)}><Icon name={icon} size={17}/><span>{name}</span></button>)}
   </nav>
  </div></header>
  <main id="main-content" tabIndex={-1} className="workspace">
   {connection==='offline'&&<div className="alert" role="alert">Local server unavailable. <button onClick={connect}>Reconnect</button></div>}
   {notice&&<div className="alert" role="status">{notice}<button className="icon-button" aria-label="Dismiss message" onClick={()=>setNotice('')}><Icon name="close" size={16}/></button></div>}
   <LazyMotion features={domAnimation}><AnimatePresence mode="wait" initial={false}><m.div key={page} className="route-transition" initial={prefersReducedMotion?false:{opacity:0,y:7}} animate={{opacity:1,y:0}} exit={prefersReducedMotion?undefined:{opacity:0,y:-4}} transition={{duration:prefersReducedMotion?0:.18,ease:"easeOut"}}>
   {page==='overview'&&<Overview {...{current,scans,ev,go}} openScan={scan=>selectScan(scan)}/>}
   {page==='upload'&&<Upload {...{files,choose,approved,setApproved,viewOnly,setViewOnly,upload,pending,examples,openExample}} ready={connection==='ready'} remove={i=>setFiles(old=>old.filter((_,j)=>j!==i))}/>}
   {page==='viewer'&&<Viewer scan={current} {...{index,step,heat,explain,explaining,go}} error={explainError}/>}
   {page==='results'&&<Results scan={current} {...{go,notes,setNotes,reviewed,setReviewed,saveReview,exportReport,exportPdf:()=>current&&downloadReviewPdf(current,notes,reviewed)}}/>}
   {page==='evaluation'&&<Evaluation {...{ev,manual,setManual,check,pending,evidence}} state={evaluationState} retry={loadEvaluation} exportEvidence={()=>{if(ev)download('NeuroScan-evaluation.json',{...ev,manual_reviews:manual,recorded_llm_review:evidence})}}/>}
   {page==='history'&&<>
    <PageHead eyebrow="WORKSPACE / HISTORY" title="Scan history" description="Compact review records are kept in this browser for 24 hours." actions={<Action secondary disabled={(!scans.length&&!proofs.length)||pending} onClick={()=>setDialog({title:'Clear saved review history?',run:()=>remove([...new Set([...scans.map(s=>s.id),...proofs.map(p=>p.id)])])})}>Clear all</Action>}/>
    {(scans.length>0||proofs.length>0)?<HistoryTable scans={scans} proofs={proofs} pending={pending} selectScan={selectScan} requestRemove={id=>setDialog({title:"Remove saved history?",run:()=>remove([id])})}/>:<Empty icon="clock" title="No session scans" description="Imported scans will appear here. Compact session summaries will remain visible here for 24 hours after an application restart." action={<Action icon="upload" onClick={()=>go('upload')}>Import MRI</Action>}/>}
   </>}
   {page==='responsible'&&<>
    <PageHead eyebrow="RESEARCH / RESPONSIBLE USE" title="Responsible AI" description="Intended use, limitations and independent verification."/>
    <div className="responsible-alert" role="note"><Icon name="info"/><div><b>{status?.disclaimer||'Research use only. Model scores are not diagnoses. Independently review every image.'}</b><p>Do not use this application to make clinical decisions.</p></div></div>
    <div className="responsible-grid">
     {[
      ['Model limitations','The classifier was trained on image-level tumor-associated labels. It cannot identify lesion boundaries, diagnose a condition or detect every abnormality.'],
      ['Data handling','Use approved, de-identified research images only. Scans are held temporarily in local memory. Check images for burned-in identifiers.'],
      ['Evaluation scope','Held-out testing is image-level. Patient-level independence and clinical performance have not been established.']
     ].map(([title,desc])=><details className="responsible-detail" key={title}><summary>{title}<span aria-hidden="true">+</span></summary><p>{desc}</p></details>)}
    </div>
   </>}
   </m.div></AnimatePresence></LazyMotion>
  </main>
  <footer className="app-footer"><span>NeuroScan Research Studio</span><span>Research use only · Independent review required</span></footer>
  <Confirm item={dialog} close={()=>setDialog(null)}/>
 </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
