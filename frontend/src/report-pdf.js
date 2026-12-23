const ascii=value=>String(value??'—').normalize('NFKD').replace(/[^\x20-\x7E]/g,' ');
const escape=value=>ascii(value).replace(/([\\()])/g,'\\$1');
function wrap(value,width=88){
 const words=ascii(value).split(/\s+/),lines=[];let line='';
 for(let word of words){
  while(word.length>width){if(line){lines.push(line);line=''}lines.push(word.slice(0,width));word=word.slice(width)}
  if(line&&line.length+word.length+1>width){lines.push(line);line=''}
  line+=(line?' ':'')+word;
 }
 if(line)lines.push(line);
 return lines;
}
export function createReviewPdf(scan,notes,reviewed){
 const f=scan.facts;
 const lines=['NEUROSCAN | RESEARCH REVIEW','', 'Scan: '+scan.source,
  'Model: '+(scan.model_id||'Unavailable'),'Threshold: '+(scan.threshold??'Unavailable'),
  'Images: '+f.total+'  Analyzed: '+f.analyzed+'  Flagged: '+f.flagged+'  Unflagged: '+f.unflagged,
  '', 'MODEL SUMMARY',...wrap(scan.summary||'No model summary available.'),'',
  'IMAGE RESULTS',...scan.slices.flatMap(r=>wrap('Image '+r.index+' | '+(r.flag==null?'Not analyzed':r.flag?'Flagged':'Unflagged')+' | Score '+(r.score==null?'Unavailable':r.score.toFixed(3)))),
  '', 'INDEPENDENT REVIEW','Reviewed: '+(reviewed?'Yes':'No'),...wrap(notes||'No notes recorded.'),
  '', 'RESEARCH USE ONLY',...wrap(scan.disclaimer||'Scores are uncalibrated. Independent review is required. This report does not establish a diagnosis.')];
 const all=lines.flatMap(l=>wrap(l));
 const pages=[];for(let i=0;i<all.length;i+=48)pages.push(all.slice(i,i+48));
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const kids=[];
 for(let i=0;i<pages.length;i++){
  const pageId=objects.length+1,streamId=pageId+1;kids.push(pageId+' 0 R');
  const stream='BT /F1 10 Tf 14 TL 48 790 Td\n'+pages[i].map((l,j)=>(j?'T* ':'')+'('+escape(l)+') Tj').join('\n')+'\nET\nBT /F1 9 Tf 48 40 Td (Page '+(i+1)+' of '+pages.length+') Tj ET';
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+streamId+' 0 R >>');
  objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
 }
 objects[1]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>';
 let pdf='%PDF-1.4\n',offsets=[0];
 objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
 const xref=pdf.length;
 pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
 pdf+='trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';
 return new Blob([pdf],{type:'application/pdf'});
}
export function downloadReviewPdf(scan,notes,reviewed){
 const url=URL.createObjectURL(createReviewPdf(scan,notes,reviewed));
 const a=document.createElement('a');a.href=url;a.download='NeuroScan-review.pdf';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
