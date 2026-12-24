"""Audit the bundled image-level split and recorded predictions.

This verifies artifact consistency, not patient or scan independence.
"""
import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

from neuroscan.review import metrics

root = Path(__file__).resolve().parents[1]
model_id = hashlib.sha256((root / 'backend/models/classifier.json').read_bytes()).hexdigest()[:12]
evaluation = json.loads((root / 'backend/models/evaluation.json').read_text(encoding='utf8'))
with (root / 'backend/models/split_manifest.csv').open(encoding='utf8', newline='') as f:
    rows = list(csv.DictReader(f))
assert evaluation['model_id'] == model_id, 'Model and evaluation differ'
assert len({r['path'] for r in rows}) == len(rows), 'Duplicate manifest paths'
groups = {}
for r in rows:
    assert groups.setdefault(r['duplicate_group'], r['split']) == r['split'], 'Group crosses splits'
test = {r['path']: r for r in rows if r['split'] == 'test'}
details = evaluation['details']
assert len(details) == len(test) and {r['path'] for r in details} == set(test), 'Test paths differ'
for r in details:
    ref = test[r['path']]
    assert r['label'] == int(ref['label']) and r['source_class'] == ref['source_class'], 'Labels differ'
measured = metrics([r['label'] for r in details], [r['flag'] for r in details])
assert measured == evaluation['metrics'], 'Metrics differ'
result = {
    'model_id': model_id, 'dataset_commit': evaluation['metadata']['commit'],
    'verified': ['model ID matches evaluation', 'manifest paths unique', 'duplicate groups do not cross splits',
                 'test prediction paths and labels match manifest', 'metrics recomputed from predictions'],
    'split_counts': dict(Counter(r['split'] for r in rows)), 'metrics': measured,
    'scan_independence_verified': False,
    'limitation': 'No verified patient or scan IDs are available. This audit checks bundled artifacts only; it cannot establish unseen scans or clinical performance.'
}
(root / 'docs/holdout_audit.json').write_text(json.dumps(result, indent=2), encoding='utf8')
print(json.dumps(result, indent=2))
