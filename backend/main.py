"""Local research API. Run with uvicorn main:app --host 127.0.0.1 --port 8000."""
import json,os,re,time,uuid,threading
from pathlib import Path
from urllib.request import Request,urlopen
from fastapi import FastAPI,File,Form,UploadFile,HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from neuroscan.imaging import decode,encode
from neuroscan.classifier import Classifier
from neuroscan.review import facts,draft,DISCLAIMER,RUBRIC,check_summary
ROOT=Path(__file__).resolve().parents[1]
MODEL=ROOT/'backend/models/classifier.json'; REPORT=ROOT/'backend/models/evaluation.json'
app=FastAPI(title='NeuroScan AI',version='2.0.0')
app.add_middleware(TrustedHostMiddleware,allowed_hosts=['localhost','127.0.0.1','testserver'])
app.add_middleware(CORSMiddleware,allow_origins=['http://localhost:5173','http://127.0.0.1:5173'],allow_methods=['GET','POST','DELETE'],allow_headers=['Content-Type'])
SCANS={}; LOCK=threading.RLock(); MAX_BYTES=64*1024*1024
@app.middleware('http')
async def safety(request,call_next):
    from starlette.responses import JSONResponse
    origin=request.headers.get('origin')
    if request.method not in ('GET','HEAD','OPTIONS') and origin and origin not in ('http://localhost:5173','http://127.0.0.1:5173','http://localhost:8000','http://127.0.0.1:8000'):
        return JSONResponse({'detail':'Local origin required.'},403)
    if request.url.path=='/api/scans':
        raw_len=request.headers.get('content-length','0') or '0'
        try:
            content_length=int(raw_len)
        except ValueError:
            return JSONResponse({'detail':'Invalid Content-Length header.'},400)
        if content_length>MAX_BYTES+2*1024*1024:
            return JSONResponse({'detail':'Upload too large.'},413)
    response=await call_next(request);response.headers['Cache-Control']='no-store';response.headers['X-Content-Type-Options']='nosniff';return response
def model():
    return Classifier(MODEL) if MODEL.exists() else None
def cleanup():
    while True:
        time.sleep(30)
        with LOCK:
            for k in list(SCANS):
                if time.monotonic()-SCANS[k]['time']>3600:del SCANS[k]
threading.Thread(target=cleanup,daemon=True).start()
def report():
    if not REPORT.exists():return None
    result=json.loads(REPORT.read_text(encoding='utf8'))
    for sample in result.get('samples',[]):sample['summary']=draft(sample['facts'])
    return result
def create_scan(images,view_only=False,source='Uploaded research scan'):
    if not images or len(images)>256 or sum(a.size for a in images)>32*1024*1024:raise HTTPException(400,'Scan exceeds slice or total pixel limit.')
    m=None if view_only else model();rows=[]
    if not view_only and m is None:
        raise HTTPException(503,'Model unavailable. Restore backend/models/classifier.json and restart the application, or explicitly choose viewer only.')
    for i,a in enumerate(images,1):
        s=m.score(a) if m else None
        quality=[]
        if float(a.std())<0.01:quality.append('Very low image contrast. The model score may be unreliable.')
        if min(a.shape)<64:quality.append('Low image resolution. The model score may be unreliable.')
        rows.append(dict(index=i,image=encode(a),score=s,flag=s>=m.threshold if m else None,quality_notes=quality))
    f=facts([r['flag'] for r in rows]);key=uuid.uuid4().hex
    with LOCK:
        while len(SCANS)>=4:del SCANS[min(SCANS,key=lambda k:SCANS[k]['time'])]
        SCANS[key]=dict(images=images,model=m,time=time.monotonic())
    return dict(id=key,source=source,slices=rows,facts=f,summary=draft(f),threshold=m.threshold if m else None,model_id=m.id if m else None,disclaimer=DISCLAIMER)
@app.get('/api/status')
def status():
    m=model();e=report()
    return dict(model=m.meta if m else None,model_id=m.id if m else None,threshold=m.threshold if m else None,evaluation_available=bool(e and m and e['model_id']==m.id),examples_available=(ROOT/'backend/data/examples/index.json').exists(),disclaimer=DISCLAIMER)
@app.post('/api/scans')
def upload(files:list[UploadFile]=File(...),approved:bool=Form(False),view_only:bool=Form(False)):
    if not approved:raise HTTPException(400,'Confirm organizer-approved, de-identified data.')
    if not 1<=len(files)<=256:raise HTTPException(400,'Select 1–256 files.')
    images=[];used=0
    try:
        natural=lambda f:[int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)',Path(f.filename or '').name)]
        for file in sorted(files,key=natural):
            raw=file.file.read(MAX_BYTES-used+1);used+=len(raw)
            if used>MAX_BYTES:raise HTTPException(413,'Combined upload exceeds 64 MiB.')
            images.extend(decode(file.filename or '',raw))
            if len(images)>256 or sum(a.size for a in images)>32*1024*1024:raise HTTPException(400,'Scan too large.')
        return create_scan(images,view_only)
    except HTTPException:raise
    except Exception as e:raise HTTPException(400,'Could not decode selected files. Check format, size and de-identification.') from e
    finally:
        for f in files:f.file.close()
@app.get('/api/examples')
def examples():
    p=ROOT/'backend/data/examples/index.json'
    return json.loads(p.read_text(encoding='utf8')) if p.exists() else []
@app.post('/api/examples/{example_id}')
def example(example_id:str):
    for item in examples():
        if item['id']==example_id:
            p=ROOT/'backend/data/examples'/item['file']
            return create_scan(decode(p.name,p.read_bytes()),False,'Official held-out image • '+item['source_class'])
    raise HTTPException(404,'Example unavailable.')
@app.post('/api/scans/{scan_id}/explain/{index}')
def explain(scan_id:str,index:int):
    with LOCK: s=SCANS.get(scan_id)
    if not s:raise HTTPException(404,'Scan expired. Reload image.')
    if not s['model'] or not 1<=index<=len(s['images']):raise HTTPException(400,'Prediction unavailable or invalid index.')
    return {'heat':s['model'].explain(s['images'][index-1]),'method':'16x16 absolute score change under median-tile occlusion. Not a lesion map.'}
@app.delete('/api/scans/{scan_id}')
def delete(scan_id:str):
    with LOCK:SCANS.pop(scan_id,None)
    return {'ok':True}
@app.get('/api/evaluation')
def evaluation():
    e=report();m=model()
    if not e or not m or e['model_id']!=m.id:return {'evaluation':None}
    return {'evaluation':e}
@app.get('/api/summary-evidence')
def summary_evidence():
    p=ROOT/'docs/summary_judge_session.json';e=report();m=model()
    if not p.exists() or not e or not m or e.get('model_id')!=m.id:return {'evidence':None}
    try:
        evidence=json.loads(p.read_text(encoding='utf8'))
        current={s['id']:s['summary'] for s in e.get('samples',[])}
        if evidence.get('model_id')!=e.get('model_id') or any(current.get(s.get('id'))!=s.get('summary') for s in evidence.get('samples',[])):return {'evidence':None}
        return {'evidence':evidence}
    except (ValueError,TypeError,AttributeError):
        return {'evidence':None}
@app.post('/api/check-summary/{sample_id}')
def local_check(sample_id:str):
    e=evaluation()['evaluation']
    s=next((s for s in (e or {}).get('samples',[]) if s['id']==sample_id),None)
    if not s:raise HTTPException(404,'Evaluation sample unavailable.')
    return check_summary(s['facts'],s['summary'])

@app.post('/api/judge/{sample_id}')
def judge(sample_id:str):
    e=evaluation()['evaluation'];s=next((s for s in (e or {}).get('samples',[]) if s['id']==sample_id),None)
    if not s:raise HTTPException(404,'Evaluation sample unavailable.')
    model_name=os.getenv('NEUROSCAN_OLLAMA_MODEL','qwen2.5:3b')
    prompt='Assess draft only versus reference model outputs. Do not make a medical diagnosis. Score each rubric key 0=fail, 1=partial, 2=pass. Return JSON {scores:{each exact key:integer}, rationale:string}. '+json.dumps(dict(facts=s['facts'],summary=s['summary'],rubric=RUBRIC))
    req=Request('http://127.0.0.1:11434/api/generate',data=json.dumps(dict(model=model_name,prompt=prompt,stream=False,format='json',options={'temperature':0})).encode(),headers={'Content-Type':'application/json'})
    try:
        with urlopen(req,timeout=120) as r: result=json.loads(json.load(r)['response'])
        if set(result['scores'])!=set(RUBRIC) or any(type(v)!=int or v not in (0,1,2) for v in result['scores'].values()) or not isinstance(result['rationale'],str):raise ValueError('Invalid rubric output')
        return dict(scores=result['scores'],rationale=result['rationale'][:2000],model=model_name,rubric_version='1.0')
    except Exception as ex:raise HTTPException(503,'Local Ollama judge unavailable or returned invalid rubric. Check it is running and model installed.') from ex
DIST=ROOT/'frontend/dist'
if DIST.exists():
    app.mount('/assets',StaticFiles(directory=DIST/'assets'),name='assets')
    @app.get('/')
    def home():return FileResponse(DIST/'index.html')
