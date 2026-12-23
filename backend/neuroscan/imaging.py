import io, gzip, base64
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS=4_194_304
MAX_SLICES=256
MAX_PIXELS=4_194_304

def normalize(a):
    a=np.asarray(a,dtype=np.float32)
    if a.ndim!=2 or a.size>MAX_PIXELS or min(a.shape)<2 or not np.isfinite(a).all():
        raise ValueError('Expected finite grayscale 2D image within pixel limit.')
    lo,hi=np.percentile(a,[1,99])
    if hi<=lo: lo,hi=float(a.min()),float(a.max())
    return np.clip((a-lo)/max(float(hi-lo),1e-6),0,1).astype(np.float32)

def decode(name,raw):
    name=name.lower()
    if name.endswith(('.nii','.nii.gz')):
        import nibabel as nib
        if name.endswith('.gz'):
            with gzip.GzipFile(fileobj=io.BytesIO(raw)) as gz: raw=gz.read(128*1024*1024+1)
        if len(raw)>128*1024*1024: raise ValueError('Volume too large.')
        img=nib.Nifti1Image.from_bytes(raw)
        if len(img.shape)!=3 or img.shape[2]>MAX_SLICES or img.shape[0]*img.shape[1]>MAX_PIXELS or np.prod(img.shape)>32*1024*1024:
            raise ValueError('Unsupported volume dimensions.')
        a=img.get_fdata(dtype=np.float32)
        return [normalize(a[:,:,i].T) for i in range(a.shape[2])]
    if name.endswith('.dcm'):
        import pydicom
        from pydicom.pixels import apply_modality_lut
        ds=pydicom.dcmread(io.BytesIO(raw))
        if str(ds.get('PatientIdentityRemoved','')).upper()!='YES': raise ValueError('Only explicitly de-identified DICOM is accepted.')
        if int(ds.get('SamplesPerPixel',1))!=1 or int(ds.Rows)*int(ds.Columns)>MAX_PIXELS or int(ds.get('NumberOfFrames',1))>MAX_SLICES or int(ds.Rows)*int(ds.Columns)*int(ds.get('NumberOfFrames',1))>32*1024*1024: raise ValueError('Unsupported DICOM dimensions.')
        a=apply_modality_lut(ds.pixel_array,ds).astype(np.float32)
        if ds.get('PhotometricInterpretation')=='MONOCHROME1':a=-a
        return [normalize(a)] if a.ndim==2 else [normalize(x) for x in a]
    if not name.endswith(('.png','.jpeg','.jpg','.bmp','.tiff','.tif')): raise ValueError('Unsupported file extension.')
    with Image.open(io.BytesIO(raw)) as im:
        if im.width*im.height>MAX_PIXELS or getattr(im,'n_frames',1)!=1: raise ValueError('Image too large or multilayer.')
        return [normalize(np.asarray(ImageOps.exif_transpose(im).convert('L')))]
def encode(a):
    im=Image.fromarray(np.uint8(a*255)); im.thumbnail((640,640))
    out=io.BytesIO();im.save(out,format='PNG')
    return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()
