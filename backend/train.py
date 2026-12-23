.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt"""Train on organizer's exact folder layout. Duplicate-aware image holdout; no patient IDs supplied."""
import argparse, csv, hashlib,json,sys,time
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
from PIL import Image
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from neuroscan.classifier import descriptor,VERSION
from neuroscan.imaging import decode
from neuroscan.review import facts,draft,metrics,RUBRIC
ROOT=Path(__file__).resolve().parents[1]
CLASSES={'glioma':1,'meningioma':1,'pituitary':1,'notumor':0}
REPO='https://github.com/Sanvitha174/Mars-Shot-X-Dataset-.git'
def run(data,models,report):
    import subprocess
    data=Path(data);models=Path(models);models.mkdir(parents=True,exist_ok=True)
    try: commit=subprocess.check_output(['git','-C',str(data),'rev-parse','HEAD'],text=True,stderr=subprocess.DEVNULL).strip()
    except Exception:commit='unverified local copy'
    try: assert subprocess.check_output(['git','-C',str(data),'remote','get-url','origin'],text=True,stderr=subprocess.DEVNULL).strip().removesuffix('.git')==REPO.removesuffix('.git')
    except Exception: print('Warning: dataset remote could not be verified. Verify official origin manually.')
    rows=[]; X=[]; phashes=[]; exact=[]
    for cls,label in CLASSES.items():
        paths=sorted((data/'Training'/cls).glob('*'))
        for path in paths:
            if path.suffix.lower() not in ('.jpg','.jpeg','.png'):continue
            raw=path.read_bytes();a=decode(path.name,raw)[0]
            im=Image.fromarray(np.asarray(a,np.float32));small=np.asarray(im.resize((9,8),Image.Resampling.BILINEAR))
            dh=int(''.join('1' if q else '0' for q in (small[:,1:]>small[:,:-1]).ravel()),2)
            rows.append(dict(path=path.relative_to(data).as_posix(),source_class=cls,label=label,sha256=hashlib.sha256(raw).hexdigest()))
            X.append(descriptor(a));phashes.append(dh);exact.append(hashlib.sha256(np.asarray(a*255,dtype=np.uint8).tobytes()).hexdigest())
        print(cls,len(paths),flush=True)
    if not rows or set(r['source_class'] for r in rows)!=set(CLASSES):raise ValueError('Expected all four Training class folders.')
    # Union images with identical normalized pixels or near-identical dHash (Hamming<=1).
    parent=list(range(len(rows)))
    def find(i):
        while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
        return i
    def union(i,j):
        a,b=find(i),find(j)
        if a!=b:parent[max(a,b)]=min(a,b)
    seen={};buckets=defaultdict(list)
    # Five disjoint bands ensure any distance <=1 shares at least one band.
    for i,(h,d) in enumerate(zip(phashes,exact)):
        if d in seen:union(i,seen[d])
        seen[d]=i
        possible=set()
        for k,(shift,width) in enumerate([(0,13),(13,13),(26,13),(39,13),(52,12)]):
            key=(k,(h>>shift)&((1<<width)-1));possible.update(buckets[key]);buckets[key].append(i)
        for j in possible:
            if (h^phashes[j]).bit_count()<=1:union(i,j)
    groups=np.array([find(i) for i in range(len(rows))]); X=np.asarray(X);y=np.array([r['label'] for r in rows])
    category=np.array([r['source_class'] for r in rows]); fold=np.full(len(rows),-1)
    for n,(_,ix) in enumerate(StratifiedGroupKFold(n_splits=7,shuffle=True,random_state=42).split(X,category,groups)):fold[ix]=n
    tr=fold>=2; va=fold==1; te=fold==0
    assert not(set(groups[tr])&set(groups[va]) or set(groups[te])&set(groups[va]) or set(groups[tr])&set(groups[te]))
    if any(len(set(y[m]))!=2 for m in (tr,va,te)):raise ValueError('Split missing a class.')
    scale=StandardScaler().fit(X[tr]); clf=LogisticRegression(max_iter=1200,class_weight='balanced',C=.15,random_state=42).fit(scale.transform(X[tr]),y[tr])
    val=clf.predict_proba(scale.transform(X[va]))[:,1]
    threshold=float(max(np.linspace(.05,.95,37),key=lambda t:(metrics(y[va],val>=t)['f1'] or 0,-abs(t-.5))))
    score=clf.predict_proba(scale.transform(X[te]))[:,1]; pred=score>=threshold
    counts={s:dict(Counter(category[m].tolist())) for s,m in [('train',tr),('validation',va),('test',te)]}
    meta=dict(name='NeuroScan spatial-gradient classifier',source=REPO,commit=commit,classes=CLASSES,counts=counts,group_counts={s:len(set(groups[m])) for s,m in [('train',tr),('validation',va),('test',te)]},limitation='Image-level holdout with exact-pixel and dHash distance <=1 duplicate groups; no patient identifiers; patient/scan independence cannot be established.',score_type='uncalibrated classifier score')
    payload=dict(version=VERSION,weight=clf.coef_[0].tolist(),mean=scale.mean_.tolist(),scale=scale.scale_.tolist(),bias=float(clf.intercept_[0]),threshold=threshold,metadata=meta)
    model=models/'classifier.json';model.write_text(json.dumps(payload,separators=(',',':')),encoding='utf8')
    for i,r in enumerate(rows):r.update(split='test' if te[i] else 'validation' if va[i] else 'train',duplicate_group=int(groups[i]))
    with (models/'split_manifest.csv').open('w',newline='',encoding='utf8') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    details=[dict(path=r['path'],source_class=r['source_class'],label=r['label'],score=float(s),flag=bool(p)) for r,s,p in zip((r for i,r in enumerate(rows) if te[i]),score,pred)]
    # Seeded sample of independent image-level reports; no invented multi-slice scan order.
    rng=np.random.default_rng(42); ids=rng.choice(len(details),size=min(12,len(details)),replace=False)
    samples=[]
    for i in ids:
        item=details[int(i)]; f=facts([item['flag']]);samples.append(dict(id=f'heldout-{int(i)+1}',facts=f,summary=draft(f),reference_label=item['label']))
    sub={cls:metrics(y[te][category[te]==cls],pred[category[te]==cls]) for cls in CLASSES}
    out=dict(metrics=metrics(y[te],pred),model_id=hashlib.sha256(model.read_bytes()).hexdigest()[:12],metadata=meta,threshold=threshold,validation=metrics(y[va],val>=threshold),details=details,subgroups=sub,samples=samples,rubric=RUBRIC,rubric_version='1.0',method='Five of seven stratified duplicate-group folds train, one validates threshold, one tests. All images originate in official Training folder. No verified patient identifiers; not clinical performance.')
    Path(report).write_text(json.dumps(out,indent=2),encoding='utf8');print(json.dumps(out['metrics']),flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--data',default=ROOT/'data/official');p.add_argument('--models',default=ROOT/'models');p.add_argument('--report',default=ROOT/'models/evaluation.json');a=p.parse_args();run(a.data,a.models,a.report)
