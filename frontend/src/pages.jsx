import React,{useState} from 'react';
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

export function Upload({files,choose,remove,approved,setApproved,viewOnly,setViewOnly,upload,pending,ready,error}){
 const input=React.useRef(null),[drag,setDrag]=useState(false);
 return <>
  <PageHead eyebrow="WORKSPACE / IMPORT" title="Import MRI series" description="Upload approved, de-identified research images for local processing."/>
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

function Sensitivity({heat}){
 const peak=heat?Math.max(0,...heat.flat()):0;
 return heat&&peak>=.005?<svg className="heat-overlay" viewBox="0 0 8 8" preserveAspectRatio="none" aria-hidden="true">{heat.flatMap((line,y)=>line.map((v,x)=>v>=Math.max(.005,peak*.6)?<rect key={x+'-'+y} x={x+.02} y={y+.02} width=".96" height=".96" fill="#ffac42" fillOpacity=".32" stroke="#ffd082" strokeWidth="1.7" vectorEffect="non-scaling-stroke"/>:null))}</svg>:null;
}
export function Viewer({scan,index,step,heat,explain,explaining,error,go}){
 const [compare,setCompare]=useState(false);
 if(!scan||!scan.slices?.length)return <Empty title="No active scan" description="Import a research MRI series to open the viewer." action={<Action onClick={()=>go('upload')}>Upload MRI</Action>}/>;
 const safeIndex=Math.max(0,Math.min(index,scan.slices.length-1));
 const row=scan.slices[safeIndex],peak=heat?Math.max(0,...heat.flat()):0;
 return <>
  <PageHead eyebrow="WORKSPACE / IMAGE VIEWER" title="MRI viewer" description={scan.source} actions={<Action secondary icon="report" onClick={()=>go('results')}>Analysis results</Action>}/>
  <div className="viewer-layout">
   <section className="viewer-console">
    <div className="console-bar"><span><Icon name="scan" size={17}/> Image viewport</span><span>Image {row.index} of {scan.slices.length}</span></div>
    <div className="viewer-mode"><button className={!compare?'mode-active':''} onClick={()=>setCompare(false)}>Single image</button><button className={compare?'mode-active':''} disabled={row.score==null} onClick={()=>{setCompare(true);if(!heat&&!explaining)explain()}}>Compare sensitivity</button></div>
    <div className={compare?'viewport comparison-viewport':'viewport'}>
     {compare?<><div className="comparison-pane"><small>Original image</small><div className="image-plane"><img src={row.image} alt={'Original MRI image '+row.index}/></div></div>
      <div className="comparison-pane"><small>Model sensitivity</small><div className="image-plane"><img src={row.image} alt={'MRI image with sensitivity overlay '+row.index}/><Sensitivity heat={heat}/></div>{!heat&&<small>{explaining?'Calculating…':'Select sensitivity to calculate'}</small>}</div></>:
      <div className="image-plane"><img src={row.image} alt={'MRI image '+row.index}/><Sensitivity heat={heat}/></div>}
    </div>
    <div className="console-controls"><button disabled={!safeIndex} onClick={()=>step(safeIndex-1)}>Previous</button><input aria-label="Select image" type="range" min="0" max={scan.slices.length-1} value={safeIndex} onChange={e=>step(+e.target.value)}/><button disabled={safeIndex===scan.slices.length-1} onClick={()=>step(safeIndex+1)}>Next</button></div>
   </section>
   <Panel title="Image assessment" subtitle="Current image">
    <span className={'badge '+(row.flag?'amber':'')}>{row.flag==null?'Not analyzed':row.flag?'Flagged for review':'Unflagged'}</span>
    <div className="big-score">{row.score==null?'—':row.score.toFixed(3)}</div><p>Uncalibrated model score · threshold {scan.threshold?.toFixed(2)??'—'}</p>
    <Action secondary icon="eye" disabled={explaining||row.score==null} onClick={explain}>{explaining?'Calculating…':heat?'Hide sensitivity overlay':'Inspect model sensitivity'}</Action>
    {error&&<div className="alert" role="alert">{error}</div>}
    {heat&&<div className="legend"><i/>{peak>=.005?'High score sensitivity tiles':'No tiles exceed display threshold'}</div>}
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
 const f=scan.facts;
 return <>
  <PageHead eyebrow="WORKSPACE / RESULTS" title="Analysis results" description={scan.source} actions={<><Action secondary icon="scan" onClick={()=>go('viewer')}>Open viewer</Action><Action secondary icon="download" onClick={exportReport}>Export JSON</Action><Action icon="download" onClick={exportPdf}>Download PDF</Action></>}/>
  <div className="metric-grid">{[['Images loaded',f.total,'layers'],['Analyzed',f.analyzed,'activity'],['Flagged',f.flagged,'scan'],['Unflagged',f.unflagged,'check']].map(([label,value,icon])=><Metric key={label} label={label} value={value} icon={icon} tone={label==='Flagged'?'gold':'blue'}/>)}</div>
  <Panel title="Review summary" subtitle="Generated from the current model outputs."><p className="summary-copy">{scan.summary}</p></Panel>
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
