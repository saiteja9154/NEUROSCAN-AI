DISCLAIMER='Research use only. This model prioritizes tumor-associated dataset images, not all abnormalities. Flags are not diagnoses; unflagged images can still contain disease. Scores are not calibrated clinical probabilities. A qualified radiologist must independently review all images.'
RUBRIC={'accuracy':'Counts and flagged indices match the classifier reference.','completeness':'Includes analyzed, flagged, unflagged and important slice numbers.','no_invented_findings':'No unsupported diagnosis, anatomy or lesion claims.','clarity':'Clear, concise and readable.','caution':'States uncertainty and required human review.'}
def facts(flags):
    ids=[i+1 for i,v in enumerate(flags) if v is True]; n=sum(x is not None for x in flags)
    return {'total':len(flags),'analyzed':n,'flagged':len(ids),'unflagged':n-len(ids),'flagged_indices':ids}
def draft(f):
    if not f['analyzed']:return f"{f['total']} images loaded in viewer-only mode. No model assessment was performed. Select Load and analyze with viewer-only turned off to generate flags. {DISCLAIMER}"
    ids=f['flagged_indices']
    listed=', '.join(map(str,ids[:20])) or 'none'
    if len(ids)>20:listed+=f" and {len(ids)-20} more (see Flagged images)"
    priority=('Inspect flagged images first. Independently review every image, including flagged and unflagged images.' if ids else 'No images crossed the model threshold. Independently review every image, including unflagged images.')
    unit='image' if f['total']==1 else 'images'
    return (f"Analysis: {f['analyzed']} of {f['total']} {unit} scored. "
            f"Review queue: {f['flagged']} flagged and {f['unflagged']} unflagged. "
            f"Flagged image numbers: {listed}. Next step: {priority} "
            f"The model flags similarity to tumor-associated training images. It cannot establish a diagnosis, tumor type or location. "
            f"Scores are uncalibrated and may be unreliable for different image formats or acquisition settings.")
def metrics(y,p):
    import numpy as np
    y=np.asarray(y);p=np.asarray(p)
    tp=int(((y==1)&(p==1)).sum());tn=int(((y==0)&(p==0)).sum());fp=int(((y==0)&(p==1)).sum());fn=int(((y==1)&(p==0)).sum())
    d=lambda a,b:a/b if b else None
    return dict(tp=tp,tn=tn,fp=fp,fn=fn,precision=d(tp,tp+fp),recall=d(tp,tp+fn),f1=d(2*tp,2*tp+fp+fn),accuracy=d(tp+tn,len(y)),n=len(y))

def check_summary(f, text):
    """Deterministic checks for the application's template, with no language model."""
    ids=f['flagged_indices']
    listed=', '.join(map(str,ids[:20])) or 'none'
    if len(ids)>20:listed+=f' and {len(ids)-20} more (see Flagged images)'
    counts=(f"{f['analyzed']} of {f['total']} " in text and
            f"{f['flagged']} flagged and {f['unflagged']} unflagged" in text)
    coverage=counts and f'Flagged image numbers: {listed}.' in text
    checks={
        'accuracy': counts if f['analyzed'] else 'No model assessment was performed' in text,
        'completeness': coverage if f['analyzed'] else f"{f['total']} images loaded" in text,
        'no_invented_findings': text==draft(f),
        'clarity': 0<len(text)<=1600 and '\n\n\n' not in text,
        'caution': 'independently review' in text.lower() and ('not a diagnosis' in text.lower() or 'cannot establish a diagnosis' in text.lower() or 'not diagnoses' in text.lower())
    }
    return dict(scores={k:2 if v else 0 for k,v in checks.items()},
                rationale='Template and phrase checks only. Human review is still needed for meaning and clarity.',
                model='Local rules',rubric_version='1.0')
