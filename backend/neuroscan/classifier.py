import json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
VERSION='pool-gradient-v2'
# 32x32 intensity pooled at two scales and 8x8 spatial gradient orientation histograms.
def descriptor(a):
    im=Image.fromarray(np.asarray(a,np.float32))
    r=np.asarray(im.resize((64,64),Image.Resampling.BILINEAR))
    coarse=np.asarray(im.resize((32,32),Image.Resampling.BILINEAR))
    gy,gx=np.gradient(r); mag=np.hypot(gx,gy); theta=(np.arctan2(gy,gx)+np.pi)%np.pi
    bins=np.minimum((theta*8/np.pi).astype(int),7)
    h=[]
    for i in range(0,64,8):
        for j in range(0,64,8):
            block=np.bincount(bins[i:i+8,j:j+8].ravel(),weights=mag[i:i+8,j:j+8].ravel(),minlength=8)
            h.extend(block/(np.linalg.norm(block)+1e-5))
    return np.r_[coarse.ravel(),h,np.quantile(r,[.1,.25,.5,.75,.9]),r.std()].astype(np.float32)
N=1542
class Classifier:
    def __init__(self,path):
        self.payload=json.loads(Path(path).read_text(encoding='utf8'))
        d=self.payload
        if d['version']!=VERSION:raise ValueError('Incompatible feature version.')
        self.w=np.asarray(d['weight'],float);self.mean=np.asarray(d['mean'],float);self.scale=np.asarray(d['scale'],float)
        self.b=float(d['bias']);self.threshold=float(d['threshold']);self.meta=d['metadata']
        if any(x.shape!=(N,) or not np.isfinite(x).all() for x in (self.w,self.mean,self.scale)) or np.any(self.scale<=0) or not np.isfinite(self.b) or not 0<self.threshold<1:raise ValueError('Invalid model artifact.')
        self.id=hashlib.sha256(Path(path).read_bytes()).hexdigest()[:12]
    def score(self,a):
        z=np.clip(((descriptor(a)-self.mean)/self.scale)@self.w+self.b,-60,60)
        return float(1/(1+np.exp(-z)))
    def explain(self,a):
        base=self.score(a);heat=np.zeros((8,8));yy=np.linspace(0,a.shape[0],9,dtype=int);xx=np.linspace(0,a.shape[1],9,dtype=int)
        for i in range(8):
            for j in range(8):
                copy=a.copy();copy[yy[i]:yy[i+1],xx[j]:xx[j+1]]=np.median(a)
                heat[i,j]=abs(base-self.score(copy))
        return heat.round(6).tolist()
