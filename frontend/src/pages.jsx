import React,{useState} from 'react';
import {ResponsiveContainer,BarChart,Bar,Cell,XAxis,YAxis,CartesianGrid,Tooltip,ReferenceLine,PieChart,Pie} from 'recharts';
import {Icon,PageHead,Panel,Action,Empty,Metric,percent,SignalArt} from './ui';

export function Overview({current,scans,ev,go}){
 const f=current?.facts;
 return <>
  {current&&<Panel title="Active review dashboard" subtitle={current.source} className="dashboard-summary"><div className="metric-grid">{[['Total images',f.total,'layers'],['Flagged',f.flagged,'scan'],['Unflagged',f.unflagged,'check'],['Analyzed',f.analyzed,'activity']].map(([label,value,icon])=><Metric key={label} {...{label,value,icon}} tone={label==='Flagged'?'gold':'blue'}/>)}</div><p>{current.summary}</p><Action secondary icon="report" onClick={()=>go('results')}>Review results</Action></Panel>}
  <div className="overview-grid">
   <section className="welcome">
    <div className="welcome-copy"><span className="glass-tag"><Icon name="activity" size={15}/> RESEARCH WORKFLOW</span>
     <h1>Imaging workspace</h1><p>Import a research MRI series to inspect images and review model outputs locally.</p>
     <div className="hero-actions"><Action icon="upload" onClick={()=>go('upload')}>Import MRI series</Action><button className="hero-link" onClick={()=>go('upload')}>New review <Icon name="arrow" size={16}/></button></div>
    </div><SignalArt/>
   </section>
   <Panel title="Session status" subtitle="Current workspace" className="session-panel">
    <div className="session-count"><span className="round-icon"><Icon name="layers"/></span><div><strong>{scans.length}</strong><small>Scans in session</small></div></div>
    <div className="session-count"><span className="round-icon teal"><Icon name="scan"/></span><div><strong>{f?.total??0}</strong><small>Images in active scan</small></div></div>
    <button className="text-button" onClick={()=>go('history')}>Open scan history <Icon name="arrow" size={16}/></button>
   </Panel>
  </div>
  <div className="section-label"><div><span className="eyebrow">REVIEW QUEUE</span><h2>Active scan</h2></div></div>
  {current?<Panel className="active-scan">
   <div className="scan-preview">{current.slices?.[0]?.image&&<img src={current.slices[0].image} alt="First image of active scan"/>}</div>
   <div className="scan-details"><span className="badge">Session scan</span><h2>{current.source}</h2><p>{f.total} images · {f.analyzed} analyzed · {f.flagged} flagged</p></div>
   <Action secondary icon="eye" onClick={()=>go('viewer')}>Open viewer</Action>
  </Panel>:<Panel className="empty-inline"><span className="round-icon"><Icon name="scan"/></span><div><h2>No active scan</h2><p>Import your own approved, de-identified images to begin.</p></div><Action secondary onClick={()=>go('upload')}>Upload MRI</Action></Panel>}
  <div className="section-label"><div><span className="eyebrow">WORKSPACE TOOLS</span><h2>Explore the workspace</h2></div></div>
  <div className="tool-grid">
   {[['viewer','scan','MRI viewer','Inspect images and sensitivity maps.'],['evaluation','chart','Model evaluation',ev?'Explore measured performance.':'Check evaluation availability.'],['responsible','info','Responsible AI','Read intended use and limitations.']].map(([dest,icon,title,desc])=><button className="tool-tile" key={dest} onClick={()=>go(dest)}><span className="round-icon"><Icon name={icon}/></span><span><b>{title}</b><small>{desc}</small></span><Icon name="arrow" size={17}/></button>)}
  </div>
 </>;
}

export function Upload({files,choose,remove,approved,setApproved,viewOnly,setViewOnly,upload,pending,ready,error,examples=[],openExample}){
 const input=React.useRef(null),[drag,setDrag]=useState(false);
 return <>
  <PageHead eyebrow="WORKSPACE / IMPORT" title="Import MRI series" description="Upload approved, de-identified research images for local processing."/>
  {examples.length>0&&<Panel title="Explore official examples" subtitle="Open a bundled held-out image to explore the viewer and model sensitivity." className="example-panel">
   <div className="example-list">{examples.map(item=><button key={item.id} disabled={pending||!ready} onClick={()=>openExample(item.id)}><Icon name="scan" size={18}/><span>{item.source_class}</span><Icon name="arrow" size={16}/></button>)}</div>
   <p className="fine-print">These are held-out research images. Scores require independent review.</p>
  </Panel>}
  <div className="import-grid">
   <Panel title="Select files" subtitle="Add one image, a slice series or a volume.">
    <div className={'dropzone '+(drag?'dragging':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);if(!pending)choose(e.dataTransfer.files)}}>
     <span className="upload-mark"><Icon name="upload" size={27}/></span><h3>Drop your MRI files here</h3>
     <p>JPEG, PNG, TIFF, BMP, NIfTI or de-identified DICOM</p>
     <input ref={input} type="file" hidden multiple accept=".jpg,.jpeg,.png,.tif,.tiff,.bmp,.nii,.gz,.dcm" onChange={e=>{choose(e.target.files);e.target.value=''}}/>
     <Action secondary onClick={()=>input.current?.click()} disabled={pending}>Browse files</Action>
    </div>
    <div className="file-heading"><b>Selected files</b><span>{files.length} / 256 files · {(files.reduce((total,file)=>total+file.size,0)/(1024*1024)).toFixed(1)} MiB / 64 MiB</span></div>
    {files.length?<div className="file-list">{files.map((f,i)=><div key={f.name+'-'+f.size+'-'+f.lastModified}><Icon name="report" size={17}/><span>{f.name}</span><button className="icon-button" aria-label={'Remove '+f.name} disabled={pending} onClick={()=>remove(i)}><Icon name="close" size={16}/></button></div>)}</div>:<p className="muted">No files selected.</p>}
   </Panel>
   <Panel title="Review settings" subtitle="Configure this import.">
    <label className="check-row"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/><span>I confirm these are permitted research images without personal identifiers.</span></label>
    <label className="check-row"><input type="checkbox" checked={viewOnly} onChange={e=>setViewOnly(e.target.checked)}/><span>Viewer only <small>Skip model scoring.</small></span></label>
    {error&&<div className="alert" role="alert">{error}</div>}
    <Action icon="arrow" disabled={!files.length||!approved||pending||!ready} onClick={upload}>{pending?'Processing…':viewOnly?'Open images':'Analyze uploaded images'}</Action>
    <p className="fine-print">Maximum 64 MiB combined. Verify slice order after import. Raw volumes and other scanners are not clinically validated.</p>
   </Panel>
  </div>
 </>;
}

const sensitivityPalettes={
 default:[[0,35,50,255],[.25,0,125,255],[.5,0,230,150],[.75,255,225,0],[1,255,35,20]],
 glioma:[[0,30,45,240],[.25,0,140,255],[.5,0,230,170],[.75,255,215,0],[1,255,35,20]],
 meningioma:[[0,70,35,190],[.25,130,65,245],[.5,220,75,215],[.75,255,125,95],[1,255,225,80]],
 pituitary:[[0,0,90,145],[.25,0,175,175],[.5,45,220,105],[.75,205,235,35],[1,255,125,20]],
 notumor:[[0,35,65,160],[.25,35,125,220],[.5,65,190,235],[.75,145,225,250],[1,235,250,255]]
};
export function Sensitivity({heat,palette='default'}){
 const canvas=React.useRef(null);
 const peak=heat?Math.max(0,...heat.flat()):0;
 React.useEffect(()=>{
  const ctx=canvas.current?.getContext('2d');
  if(!ctx||!heat?.length||!heat[0]?.length||peak<.005)return;
  const size=256, pixels=ctx.createImageData(size,size), rows=heat.length, cols=heat[0].length;
  const stops=sensitivityPalettes[palette]||sensitivityPalettes.default;
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const gx=clamp((x+.5)*cols/size-.5,cols-1),gy=clamp((y+.5)*rows/size-.5,rows-1);
   const x0=Math.floor(gx),y0=Math.floor(gy),x1=Math.min(x0+1,cols-1),y1=Math.min(y0+1,rows-1);
   const dx=gx-x0,dy=gy-y0;
   const v=(heat[y0][x0]*(1-dx)+heat[y0][x1]*dx)*(1-dy)+(heat[y1][x0]*(1-dx)+heat[y1][x1]*dx)*dy;
   const t=clamp(v/peak,1);
   let k=0;while(k<stops.length-2&&t>stops[k+1][0])k++;
   const lo=stops[k],hi=stops[k+1],mix=(t-lo[0])/(hi[0]-lo[0]),i=(y*size+x)*4;
   for(let c=1;c<=3;c++)pixels.data[i+c-1]=Math.round(lo[c]+mix*(hi[c]-lo[c]));
   pixels.data[i+3]=Math.round(255*(.22+.43*t));
  }
  ctx.putImageData(pixels,0,0);
 },[heat,peak,palette]);
 return heat&&peak>=.005?<canvas ref={canvas} className="heat-overlay" width="256" height="256" aria-hidden="true"/>:null;
}
export function Viewer({scan,index,step,heat,explain,explaining,error,go}){
 const [compare,setCompare]=useState(false);
 if(!scan||!scan.slices?.length)return <Empty title="No active scan" description="Import a research MRI series to open the viewer." action={<Action onClick={()=>go('upload')}>Upload MRI</Action>}/>;
 const safeIndex=Math.max(0,Math.min(index,scan.slices.length-1));
 const row=scan.slices[safeIndex],peak=heat?Math.max(0,...heat.flat()):0;
 const sourceClass=scan.source?.match(/^Official held-out image • (glioma|meningioma|pituitary|notumor)$/i)?.[1]?.toLowerCase();
 const palette=sourceClass||'default';
 return <>
  <PageHead eyebrow="WORKSPACE / IMAGE VIEWER" title="MRI viewer" description={scan.source} actions={<Action secondary icon="report" onClick={()=>go('results')}>Analysis results</Action>}/>
  <div className="viewer-layout">
   <section className="viewer-console">
    <div className="console-bar"><span><Icon name="scan" size={17}/> Image viewport</span><span>Image {row.index} of {scan.slices.length}</span></div>
    <div className="viewer-mode"><button className={!compare?'mode-active':''} onClick={()=>setCompare(false)}>Single image</button><button className={compare?'mode-active':''} disabled={row.score==null} onClick={()=>{setCompare(true);if(!heat&&!explaining)explain()}}>Compare sensitivity</button></div>
    <div className={compare?'viewport comparison-viewport':'viewport'}>
     {compare?<><div className="comparison-pane"><small>Original image</small><div className="image-plane"><img src={row.image} alt={'Original MRI image '+row.index}/></div></div>
      <div className="comparison-pane"><small>Model sensitivity</small><div className="image-plane"><img src={row.image} alt={'MRI image with sensitivity overlay '+row.index}/><Sensitivity heat={heat} palette={palette}/></div>{!heat&&<small>{explaining?'Calculating…':'Select sensitivity to calculate'}</small>}</div></>:
      <div className="image-plane"><img src={row.image} alt={'MRI image '+row.index}/><Sensitivity heat={heat} palette={palette}/></div>}
    </div>
    <div className="console-controls"><button disabled={!safeIndex} onClick={()=>step(safeIndex-1)}>Previous</button><input aria-label="Select image" type="range" min="0" max={scan.slices.length-1} value={safeIndex} onChange={e=>step(+e.target.value)}/><button disabled={safeIndex===scan.slices.length-1} onClick={()=>step(safeIndex+1)}>Next</button></div>
   </section>
   <Panel title="Image assessment" subtitle="Current image">
    <span className={'badge '+(row.flag?'amber':'')}>{row.flag==null?'Not analyzed':row.flag?'Flagged for review':'Unflagged'}</span>
    <div className="big-score">{row.score==null?'—':row.score.toFixed(3)}</div><p>Uncalibrated model score · threshold {scan.threshold?.toFixed(2)??'—'}</p>
    <Action secondary icon="eye" disabled={explaining||row.score==null} onClick={explain}>{explaining?'Calculating…':heat?'Hide sensitivity overlay':'Inspect model sensitivity'}</Action>
    {error&&<div className="alert" role="alert">{error}</div>}
    {heat&&<div className="legend"><i/>{peak>=.005?(sourceClass?'Example source palette · '+sourceClass+' · relative sensitivity':'Interpolated sensitivity · blue low, red high'):'No tiles exceed display threshold'}</div>}
    <p className="fine-print">Sensitivity maps show score changes when tiles are masked. They do not locate abnormal tissue or establish a diagnosis.</p>
    {row.quality_notes?.map(n=><p className="fine-print" key={n}>{n}</p>)}
   </Panel>
  </div>
  <Panel title="Image filmstrip" subtitle="Select an image to inspect.">
   <div className="filmstrip">{scan.slices.map((r,i)=><button className={i===safeIndex?'chosen':''} key={r.index} aria-label={'Image '+r.index} aria-pressed={i===safeIndex} onClick={()=>step(i)}><img src={r.image} alt=""/><span>{r.index}</span></button>)}</div>
  </Panel>
 </>;
}

export function Results({scan,go,notes,setNotes,reviewed,setReviewed,saveReview,exportReport,exportPdf}){
 if(!scan)return <Empty title="No analysis results" description="Import an MRI series to generate a review." action={<Action onClick={()=>go('upload')}>Upload MRI</Action>}/>;
 const f=scan.facts,[summaryOpen,setSummaryOpen]=useState(false);
 const sliceChart=scan.slices.map(r=>({name:String(r.index),score:r.score==null?null:Number((r.score*100).toFixed(1)),flag:r.flag}));
 const distribution=[{name:'Flagged',value:f.flagged,color:'#ee9b69'},{name:'Unflagged',value:f.unflagged,color:'#54c5b1'}].filter(d=>d.value>0);
 return <>
  <PageHead eyebrow="WORKSPACE / RESULTS" title="Analysis results" description={scan.source} actions={<><Action secondary icon="scan" onClick={()=>go('viewer')}>Open viewer</Action><Action secondary icon="download" onClick={exportReport}>Export JSON</Action><Action icon="download" disabled={!f.analyzed} onClick={exportPdf}>Download PDF</Action></>}/>
  <div className="metric-grid">{[['Images loaded',f.total,'layers'],['Analyzed',f.analyzed,'activity'],['Flagged',f.flagged,'scan'],['Unflagged',f.unflagged,'check']].map(([label,value,icon])=><Metric key={label} label={label} value={value} icon={icon} tone={label==='Flagged'?'gold':'blue'}/>)}</div>
  {f.flagged>0&&<div className="review-callout"><div><b>Flagged images ready for inspection</b><p>Review the model sensitivity alongside the original image.</p></div><Action secondary icon="scan" onClick={()=>go('viewer',scan.slices.findIndex(r=>r.flag))}>Inspect first flag</Action></div>}
  <div className="results-charts">
   <Panel title="Slice scores" subtitle="Actual model score for each analyzed image. Flagged slices are highlighted." className="results-chart-panel">
    {sliceChart.some(r=>r.score!=null)?<div className="results-chart"><ResponsiveContainer width="100%" height={240}><BarChart data={sliceChart} margin={{top:10,right:12,left:0,bottom:4}}>
     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dce4ef"/>
     <XAxis dataKey="name" tick={{fontSize:11,fill:'#53647a'}} label={{value:'Image number',position:'insideBottom',offset:-2,fontSize:11,fill:'#687891'}}/>
     <YAxis domain={[0,100]} tick={{fontSize:11,fill:'#53647a'}} width={35}/>
     <Tooltip formatter={(v)=>[v==null?'Not analyzed':v+'%','Model score']} labelFormatter={label=>'Image '+label}/>
     {scan.threshold!=null&&<ReferenceLine y={scan.threshold*100} stroke="#8c6de0" strokeDasharray="5 4" label={{value:'Flag threshold',position:'insideTopRight',fontSize:10,fill:'#7058bd'}}/>}
     <Bar dataKey="score" radius={[4,4,0,0]} maxBarSize={30}>{sliceChart.map((r,i)=><Cell key={i} fill={r.flag?'#ee9b69':r.score==null?'#b8c3d1':'#54c5b1'}/>)}</Bar>
    </BarChart></ResponsiveContainer></div>:<p className="muted">Slice scores are unavailable.</p>}
   </Panel>
   <Panel title="Review distribution" subtitle="Flagged and unflagged image counts.">
    {distribution.length?<div className="distribution-chart"><ResponsiveContainer width="100%" height={205}><PieChart><Pie data={distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={78} paddingAngle={3}>{distribution.map(item=><Cell key={item.name} fill={item.color}/>)}</Pie><Tooltip formatter={(v,name)=>[v,name]}/></PieChart></ResponsiveContainer>
     <div className="distribution-legend">{distribution.map(item=><span key={item.name}><i style={{background:item.color}}/>{item.name}<b>{item.value}</b></span>)}</div></div>:<p className="muted">No analyzed images to summarize.</p>}
   </Panel>
  </div>
  <Panel title="Review summary" subtitle="Generated from the current model outputs." action={<Action secondary icon="eye" onClick={()=>setSummaryOpen(true)}>View summary</Action>}><p className="summary-copy">{scan.summary}</p></Panel>
  {summaryOpen&&<div className="summary-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSummaryOpen(false)}}><section className="summary-dialog" role="dialog" aria-modal="true" aria-labelledby="summary-dialog-title">
   <div className="summary-dialog-head"><div><span className="eyebrow">MODEL GENERATED REVIEW</span><h2 id="summary-dialog-title">Analysis summary</h2></div><button className="icon-button" aria-label="Close summary" onClick={()=>setSummaryOpen(false)}>×</button></div>
   <p className="summary-dialog-scan">{scan.source}</p><p className="summary-dialog-copy">{scan.summary}</p>
   <div className="summary-dialog-stats"><span>Analyzed <b>{f.analyzed}</b></span><span>Flagged <b>{f.flagged}</b></span><span>Unflagged <b>{f.unflagged}</b></span></div>
   <p className="fine-print">Research use only. Scores are uncalibrated and require independent radiologist review.</p>
   <div className="modal-actions"><Action secondary onClick={()=>setSummaryOpen(false)}>Close</Action><Action icon="scan" onClick={()=>{setSummaryOpen(false);go('viewer',scan.slices.findIndex(r=>r.flag))}}>Inspect flagged images</Action></div>
  </section></div>}
  <Panel title="Image review queue" subtitle="Open any image to inspect it in the viewer.">
   <div className="table-scroll"><table><thead><tr><th>Image</th><th>Score</th><th>Review status</th><th>Action</th></tr></thead><tbody>{scan.slices.map((r,i)=><tr key={r.index}><td>Image {r.index}</td><td>{r.score?.toFixed(3)??'—'}</td><td><span className={'badge '+(r.flag?'amber':'')}>{r.flag==null?'Not analyzed':r.flag?'Flagged':'Unflagged'}</span></td><td><button onClick={()=>go('viewer',i)}>Inspect</button></td></tr>)}</tbody></table></div>
  </Panel>
  <Panel title="Independent review" subtitle="Record your review without personal identifiers.">
   <label className="field-label">Review notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add review notes…"/></label>
   <label className="check-row"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> I independently reviewed all images.</label>
   <Action icon="check" onClick={saveReview}>Save session review</Action>
  </Panel>
 </>;
}
