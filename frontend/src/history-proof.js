const KEY='neuroscan-history-proof-v1';
const DAY=24*60*60*1000;
export const HISTORY_TTL=DAY;
function compact(scan,createdAt=Date.now()){
 const facts=scan.facts||{};
 return {
  id:String(scan.id),source:String(scan.source||'Research scan'),
  total:Number(facts.total||0),analyzed:Number(facts.analyzed||0),
  flagged:Number(facts.flagged||0),unflagged:Number(facts.unflagged||0),
  flaggedIndices:Array.isArray(facts.flagged_indices)?facts.flagged_indices.slice(0,256):[],
  summary:String(scan.summary||''),modelId:scan.model_id||null,
  reviewed:!!scan.reviewed,createdAt,expiresAt:createdAt+DAY
 };
}
function read(){
 try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value:[]}catch{return []}
}
export function loadHistoryProofs(now=Date.now()){
 const valid=read().filter(item=>item&&Number.isFinite(item.expiresAt)&&item.expiresAt>now);
 try{localStorage.setItem(KEY,JSON.stringify(valid))}catch{}
 return valid.sort((a,b)=>b.createdAt-a.createdAt);
}
export function saveHistoryProof(scan){
 if(!scan?.id)return loadHistoryProofs();
 const existing=loadHistoryProofs();
 const previous=existing.find(item=>item.id===String(scan.id));
 const next=compact(scan,previous?.createdAt||Date.now());
 const items=[next,...existing.filter(item=>item.id!==next.id)].slice(0,100);
 try{localStorage.setItem(KEY,JSON.stringify(items))}catch{}
 return items;
}
export function removeHistoryProofs(ids){
 const remove=new Set(ids.map(String));
 const items=loadHistoryProofs().filter(item=>!remove.has(item.id));
 try{localStorage.setItem(KEY,JSON.stringify(items))}catch{}
 return items;
}
export function remainingHistoryTime(expiresAt,now=Date.now()){
 const ms=Math.max(0,expiresAt-now),hours=Math.floor(ms/3600000),minutes=Math.ceil((ms%3600000)/60000);
 return hours?hours+'h '+minutes+'m left':minutes+'m left';
}
