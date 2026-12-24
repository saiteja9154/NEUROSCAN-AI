import React,{useEffect,useState} from 'react';
import {ResponsiveContainer,BarChart,Bar,Cell,XAxis,YAxis,CartesianGrid,Tooltip,ReferenceLine,PieChart,Pie} from 'recharts';
import {Icon,PageHead,Panel,Action,Empty,Metric,percent} from './ui';

export function Overview({current,scans,ev,go,openScan}){
 const f=current?.facts;
 const distribution=current?[{name:'Flagged',value:f.flagged,color:'#dc2626'},{name:'Unflagged',value:f.unflagged,color:'#0f766e'}].filter(x=>x.value>0):[];
 return <>
  <PageHead eyebrow="WORKSPACE / OVERVIEW" title="Research dashboard" description="MRI review activity, model outputs and evaluation evidence in one workspace." actions={<Action icon="upload" onClick={()=>go('upload')}>New MRI review</Action>}/>
  <section className="overview-hero"><div><span className="overview-kicker"><Icon name="activity" size={15}/> NEUROSCAN RESEARCH WORKSPACE</span><h2>Review every image with context.</h2><p>Import approved scans, inspect model sensitivity and keep image-level findings together.</p></div><div className="overview-hero-aside"><span className="overview-status-dot"/><div><b>{current?'Scan in review':'Workspace ready'}</b><small>{current?current.source:'No active scan selected'}</small></div><Action secondary icon={current?'scan':'upload'} onClick={()=>current?go('viewer'):go('upload')}>{current?'Continue review':'Start a review'}</Action></div></section>
  <div className="metric-grid overview-kpis">
   <Metric label="Session scans" value={scans.length} detail="Current session" icon="layers"/>
   <Metric label="Images in active scan" value={f?.total??0} detail={current?'Loaded image count':'No active scan'} icon="scan"/>
   <Metric label="Flagged for review" value={f?.flagged??0} detail={current?'Model flagged images':'Available after analysis'} icon="report" tone="gold"/>
   <Metric label="Evaluation images" value={ev?.metrics?.n?.toLocaleString?.()??'—'} detail={ev?'Held-out benchmark':'Evaluation unavailable'} icon="chart"/>
  </div>
  <div className="overview-dashboard-grid">
   <Panel title="Current scan" subtitle={current?current.source:'Live session review'} className="overview-current-panel">
    {current?<div className="overview-current"><div className="overview-mri-preview"><img src={current.slices?.[0]?.image} alt="First image in the active scan"/><span>IMAGE 1 · PREVIEW</span></div><div className="overview-current-copy"><span className="badge">{current.reviewed?'Reviewed':'Review available'}</span><h3>{current.source}</h3><p>{f.total} images loaded · {f.analyzed} analyzed</p><div className="overview-count-row"><span><i className="status-dot flagged-dot"/>Flagged <b>{f.flagged}</b></span><span><i className="status-dot clear-dot"/>Unflagged <b>{f.unflagged}</b></span></div><div className="overview-actions"><Action onClick={()=>go('viewer')}>Open MRI viewer</Action><Action secondary icon="report" onClick={()=>go('results')}>Review results</Action></div></div></div>:<div className="overview-empty"><div className="overview-empty-icon"><Icon name="scan" size={25}/></div><h3>No active scan</h3><p>Upload an approved, de-identified MRI series to begin a review.</p><Action icon="upload" onClick={()=>go('upload')}>Import MRI series</Action></div>}
   </Panel>
   <Panel title="Review distribution" subtitle={current?'Actual analyzed image results':'Appears after a scan is analyzed.'} className="overview-distribution-panel">
    {current&&f.analyzed>0?<div className="overview-distribution"><div className="overview-donut"><ResponsiveContainer width="100%" height={210}><PieChart><Pie data={distribution} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">{distribution.map(item=><Cell key={item.name} fill={item.color}/>)}</Pie><Tooltip formatter={(value,name)=>[value,name]}/></PieChart></ResponsiveContainer><div className="donut-center"><b>{f.analyzed}</b><span>ANALYZED</span></div></div><div className="overview-distribution-legend">{distribution.map(item=><div key={item.name}><span><i style={{background:item.color}}/>{item.name}</span><b>{item.value}</b></div>)}</div><p className="overview-chart-note">Model flags are review prompts, not confirmed findings.</p></div>:<div className="overview-chart-empty"><span className="overview-empty-icon"><Icon name="activity"/></span><b>Nothing to chart yet</b><p>Counts will appear here after the model analyzes images.</p></div>}
   </Panel>
  </div>
  <div className="overview-dashboard-grid overview-lower-grid">
   <Panel title="Recent session scans" subtitle="Scans currently available in this session" action={<button className="text-button" onClick={()=>go('history')}>Scan history <Icon name="arrow" size={15}/></button>}>
    {scans.length?<div className="overview-recent-list">{scans.slice().reverse().map(scan=><button className="overview-recent-row" key={scan.id} onClick={()=>openScan(scan)}><span className="recent-scan-icon"><Icon name="scan" size={17}/></span><span className="recent-scan-copy"><b>{scan.source}</b><small>{scan.facts.total} images · {scan.facts.analyzed} analyzed</small></span><span className="recent-scan-state">{scan.reviewed?'Reviewed':scan.facts.analyzed?'Ready to review':'Viewer only'}</span><Icon name="arrow" size={16}/></button>)}</div>:<p className="overview-no-history">No scans in this session yet. Previous session proofs remain in Scan history.</p>}
   </Panel>
   <Panel title="Measured model performance" subtitle="Held-out image-level evaluation" action={<button className="text-button" onClick={()=>go('evaluation')}>Open evaluation <Icon name="arrow" size={15}/></button>}>
    {ev?.metrics?<div className="overview-eval-grid">{[['Accuracy',ev.metrics.accuracy],['Precision',ev.metrics.precision],['Recall',ev.metrics.recall],['F1 score',ev.metrics.f1]].map(([label,value])=><div key={label}><span>{label}</span><b>{percent(value)}</b></div>)}<p>Benchmark metrics describe the provided evaluation set. Patient-level independence has not been verified.</p></div>:<p className="overview-no-history">Evaluation data is unavailable. Use the Evaluation page to retry loading the benchmark.</p>}
   </Panel>
  </div>
  <div className="overview-quick-actions">{[['viewer','scan','MRI viewer','Inspect a scan and model sensitivity.'],['history','clock','Scan history','Find current and previous session proofs.'],['responsible','info','Responsible AI','Read intended use and model limitations.']].map(([dest,icon,title,description])=><button key={dest} onClick={()=>go(dest)}><span className="quick-action-icon"><Icon name={icon}/></span><span><b>{title}</b><small>{description}</small></span><Icon name="arrow" size={16}/></button>)}</div>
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

const sensitivityStops=[[0,28,73,156],[.25,25,113,224],[.5,40,205,211],[.75,255,205,54],[1,231,47,60]];
export function Sensitivity({heat,opacity=.42}){
 const canvas=React.useRef(null);
 const peak=heat?Math.max(0,...heat.flat()):0;
 React.useEffect(()=>{
  const ctx=canvas.current?.getContext('2d');
  if(!ctx||!heat?.length||!heat[0]?.length||peak<.000001)return;
  const size=512, pixels=ctx.createImageData(size,size), rows=heat.length, cols=heat[0].length;
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const gx=clamp((x+.5)*cols/size-.5,cols-1),gy=clamp((y+.5)*rows/size-.5,rows-1);
   const x0=Math.floor(gx),y0=Math.floor(gy),x1=Math.min(x0+1,cols-1),y1=Math.min(y0+1,rows-1);
   const dx=gx-x0,dy=gy-y0;
   const v=(heat[y0][x0]*(1-dx)+heat[y0][x1]*dx)*(1-dy)+(heat[y1][x0]*(1-dx)+heat[y1][x1]*dx)*dy;
   // Gamma scaling lifts measured low-strength regions without changing their
   // ordering; all opacity still comes from the model's occlusion scores.
   const t=Math.pow(clamp(v/peak,1),.35);
   let k=0;while(k<sensitivityStops.length-2&&t>sensitivityStops[k+1][0])k++;
   const lo=sensitivityStops[k],hi=sensitivityStops[k+1],mix=(t-lo[0])/(hi[0]-lo[0]),i=(y*size+x)*4;
   for(let c=1;c<=3;c++)pixels.data[i+c-1]=Math.round(lo[c]+mix*(hi[c]-lo[c]));
   pixels.data[i+3]=Math.round(255*.85*t);
  }
  ctx.putImageData(pixels,0,0);
 },[heat,peak]);
 return heat&&peak>=.000001?<canvas ref={canvas} className="heat-overlay" width="512" height="512" style={{opacity}} aria-label="AI Attention Region derived from model sensitivity"/>:null;
}
export function Viewer({scan,index,step,heat,explain,explaining,error,go}){
 const [compare,setCompare]=useState(false),[zoom,setZoom]=useState(100),[brightness,setBrightness]=useState(100),[contrast,setContrast]=useState(100),[filter,setFilter]=useState("all"),[highlightVisible,setHighlightVisible]=useState(true),[opacity,setOpacity]=useState(70);
 const safeIndex=scan?.slices?.length?Math.max(0,Math.min(index,scan.slices.length-1)):0;
 const row=scan?.slices?.[safeIndex];
 useEffect(()=>{if(row){setHighlightVisible(true);if(row.flag===true&&!heat&&!explaining)explain()}},[scan?.id,row?.index,row?.flag]);
 if(!scan||!scan.slices?.length)return <Empty title="No active scan" description="Import a research MRI series to open the viewer." action={<Action onClick={()=>go('upload')}>Upload MRI</Action>}/>;
 const peak=heat?Math.max(0,...heat.flat()):0;
 return <>
  <PageHead eyebrow="WORKSPACE / IMAGE VIEWER" title="MRI viewer" description={scan.source} actions={<Action secondary icon="report" onClick={()=>go('results')}>Analysis results</Action>}/>
  <div className="viewer-layout">
   <section className="viewer-console">
    <div className="console-bar"><span><Icon name="scan" size={17}/> Image viewport</span><span>Image {row.index} of {scan.slices.length}</span></div>
    <div className="viewer-mode"><button className={!compare?'mode-active':''} onClick={()=>setCompare(false)}>Single image</button><button className={compare?'mode-active':''} disabled={row.score==null} onClick={()=>{setCompare(true);if(!heat&&!explaining)explain()}}>Compare sensitivity</button></div>
    <div className={compare?'viewport comparison-viewport':'viewport'} style={{'--image-zoom':zoom/100,'--image-brightness':brightness+'%','--image-contrast':contrast+'%'}}>
     {compare?<><div className="comparison-pane"><small>Original image</small><div className="image-plane"><img src={row.image} alt={'Original MRI image '+row.index}/></div></div>
      <div className="comparison-pane"><small>AI Attention Region</small><div className="image-plane"><img src={row.image} alt={'MRI image with AI attention overlay '+row.index}/>{highlightVisible&&<Sensitivity heat={heat} opacity={opacity/100}/>}</div>{!heat&&<small>{explaining?'Calculating…':'Sensitivity explanation unavailable'}</small>}</div></>:
      <div className="image-plane"><img src={row.image} alt={'MRI image '+row.index}/>{highlightVisible&&heat&&<><Sensitivity heat={heat} opacity={opacity/100}/><span className="attention-region-label">AI Attention Region</span></>}</div>}
    </div>
    <div className="viewer-tools">
     {[['Zoom',zoom,setZoom,50,200,10],['Brightness',brightness,setBrightness,50,150,5],['Contrast',contrast,setContrast,50,180,5]].map(([name,value,setValue,min,max,stepSize])=><label key={name}>{name}<input aria-label={name} type="range" min={min} max={max} step={stepSize} value={value} onChange={e=>setValue(+e.target.value)}/><span>{value}%</span></label>)}
     {row.score!=null&&<label className="highlight-toggle"><input type="checkbox" aria-label="AI highlighting" checked={highlightVisible} onChange={e=>{const enabled=e.target.checked;setHighlightVisible(enabled);if(enabled&&!heat&&!explaining)explain()}}/>AI highlighting</label>}
     {row.score!=null&&<label>Highlight opacity<input aria-label="Highlight opacity" type="range" min="25" max="100" step="5" value={opacity} onChange={e=>setOpacity(+e.target.value)}/><span>{opacity}%</span></label>}
     <button onClick={()=>{setZoom(100);setBrightness(100);setContrast(100)}}>Reset view</button>
    </div>
    <div className="console-controls"><button disabled={!safeIndex} onClick={()=>step(safeIndex-1)}>Previous</button><input aria-label="Select image" type="range" min="0" max={scan.slices.length-1} value={safeIndex} onChange={e=>step(+e.target.value)}/><button disabled={safeIndex===scan.slices.length-1} onClick={()=>step(safeIndex+1)}>Next</button></div>
   </section>
   <Panel title="Image assessment" subtitle="Current image">
    <span className={'badge '+(row.flag?'amber':'')}>{row.flag==null?'Not analyzed':row.flag?'Flagged for review':'Unflagged'}</span>
    <div className="big-score">{row.score==null?'—':row.score.toFixed(3)}</div><p>Uncalibrated model score · threshold {scan.threshold?.toFixed(2)??'—'}</p>
    <Action secondary icon="eye" disabled={explaining||row.score==null} onClick={()=>{setHighlightVisible(v=>!v);if(!highlightVisible&&!heat&&!explaining)explain()}}>{explaining?'Calculating…':highlightVisible?'Hide AI highlighting':'Show AI highlighting'}</Action>
    {error&&<div className="alert" role="alert">{error}</div>}
    {row.flag===true&&<div className="legend"><i/>Flagged for review · AI Attention Region</div>}
    {row.flag===false&&<div className="legend">Unflagged · below the model review threshold</div>}
    {heat&&<div className="legend">Relative score sensitivity · warmer color indicates greater model response</div>}
    <p className="fine-print">AI Attention Region shows how masking each image region changed this model’s score. It is not a confirmed tumour location, lesion segmentation or diagnosis.</p>
    {row.quality_notes?.map(n=><p className="fine-print" key={n}>{n}</p>)}
   </Panel>
  </div>
  <Panel title="Image filmstrip" subtitle="Filter slices and select an image to inspect.">
   <div className="detail-tabs viewer-filters" role="tablist" aria-label="Filter images">{['all','flagged','unflagged'].map(value=><button key={value} role="tab" aria-selected={filter===value} className={filter===value?'selected':''} onClick={()=>setFilter(value)}>{value==='all'?'All':value==='flagged'?'Flagged':'Unflagged'} <span>{value==='all'?scan.slices.length:value==='flagged'?scan.slices.filter(r=>r.flag===true).length:scan.slices.filter(r=>r.flag===false).length}</span></button>)}</div>
   <div className="filmstrip">{scan.slices.map((r,i)=>({r,i})).filter(({r})=>filter==='all'||(filter==='flagged'?r.flag===true:r.flag===false)).map(({r,i})=><button className={i===safeIndex?'chosen':''} key={r.index} aria-label={'Image '+r.index} aria-pressed={i===safeIndex} onClick={()=>step(i)}><img src={r.image} alt=""/><span>{r.index}</span></button>)}</div>
  </Panel>
 </>;
}

export function Results({scan,go,notes,setNotes,reviewed,setReviewed,saveReview,exportReport,exportPdf}){
 const [summaryOpen,setSummaryOpen]=useState(false),[selectedImage,setSelectedImage]=useState(0);
 useEffect(()=>setSelectedImage(0),[scan?.id]);
 if(!scan)return <Empty title="No analysis results" description="Import an MRI series to generate a review." action={<Action onClick={()=>go('upload')}>Upload MRI</Action>}/>;
 const f=scan.facts,selectedRow=scan.slices?.[selectedImage]||scan.slices?.[0];
 const sliceChart=scan.slices.map(r=>({name:String(r.index),score:r.score==null?null:Number((r.score*100).toFixed(1)),flag:r.flag}));
 const distribution=[{name:'Flagged',value:f.flagged,color:'#dc2626'},{name:'Unflagged',value:f.unflagged,color:'#0f766e'}].filter(d=>d.value>0);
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
     <Bar dataKey="score" radius={[4,4,0,0]} maxBarSize={30}>{sliceChart.map((r,i)=><Cell key={i} fill={r.flag?'#dc2626':r.score==null?'#b8c3d1':'#0f766e'}/>)}</Bar>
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
  <div className="results-review-layout">
   <Panel title="Image review queue" subtitle="Select an image to preview its scan and score alongside the list.">
    <div className="table-scroll"><table><thead><tr><th>Image</th><th>Model score</th><th>Review status</th></tr></thead><tbody>{scan.slices.map((r,i)=><tr key={r.index} className={selectedImage===i?'result-row-selected':''} onClick={()=>setSelectedImage(i)}><td><button type="button" className="image-row-select" aria-pressed={selectedImage===i} onClick={e=>{e.stopPropagation();setSelectedImage(i)}}>Image {r.index}</button></td><td className="result-score-cell">{r.score?.toFixed(3)??'—'}</td><td><span className={'badge '+(r.flag?'amber':'')}>{r.flag==null?'Not analyzed':r.flag?'Flagged':'Unflagged'}</span></td></tr>)}</tbody></table></div>
   </Panel>
   {selectedRow&&<Panel title={'Image '+selectedRow.index+' preview'} subtitle="Selected model output" className="selected-result-panel">
    <div className="selected-result-image"><img src={selectedRow.image} alt={'MRI image '+selectedRow.index}/><span className={'badge '+(selectedRow.flag?'amber':'')}>{selectedRow.flag==null?'Not analyzed':selectedRow.flag?'Flagged':'Unflagged'}</span></div>
    <div className="selected-result-score"><div><span>MODEL SCORE</span><strong>{selectedRow.score?.toFixed(3)??'—'}</strong></div><div><span>FLAG THRESHOLD</span><b>{scan.threshold?.toFixed(2)??'—'}</b></div></div>
    <div className="result-mini-chart"><b>Image score vs threshold</b>{selectedRow.score!=null?<div role="img" aria-label={'Image '+selectedRow.index+' model score '+(selectedRow.score*100).toFixed(1)+' percent; threshold '+((scan.threshold??0)*100).toFixed(0)+' percent'}><ResponsiveContainer width="100%" height={112}><BarChart data={[{name:'Selected image',score:Number((selectedRow.score*100).toFixed(1))}]} layout="vertical" margin={{top:12,right:12,left:8,bottom:4}}><CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={false} stroke="#e2e7ef"/><XAxis type="number" domain={[0,100]} tick={{fontSize:10,fill:'#64748b'}} ticks={[0,25,50,75,100]}/><YAxis type="category" dataKey="name" hide/><Tooltip formatter={v=>[v+'%','Model score']}/>{scan.threshold!=null&&<ReferenceLine x={scan.threshold*100} stroke="#4f46e5" strokeDasharray="4 3" label={{value:'Threshold',position:'insideTopRight',fontSize:9,fill:'#4f46e5'}}/>}<Bar dataKey="score" barSize={22} radius={[4,4,4,4]} fill={selectedRow.flag?'#dc2626':'#0f766e'}/></BarChart></ResponsiveContainer></div>:<p className="fine-print">This image was not analyzed, so no score is available.</p>}</div>
    <Action secondary icon="scan" onClick={()=>go('viewer',selectedImage)}>Open in MRI viewer</Action>
    <p className="fine-print">Model scores are uncalibrated review signals, not confirmed findings or diagnoses.</p>
   </Panel>}
  </div>
  <Panel title="Independent review" subtitle="Record your review without personal identifiers.">
   <label className="field-label">Review notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add review notes…"/></label>
   <label className="check-row"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> I independently reviewed all images.</label>
   <Action icon="check" onClick={saveReview}>Save session review</Action>
  </Panel>
 </>;
}
