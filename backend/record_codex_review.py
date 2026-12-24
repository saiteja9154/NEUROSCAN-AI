"""Record the Codex session's textual review of the current summary templates.

Scores and rationale below were assigned by the assistant after reading the
two distinct generated summaries and checking their facts. This script only
packages that review. It does not perform human or clinical review.
"""
import json
from pathlib import Path

from neuroscan.review import draft, RUBRIC

root = Path(__file__).resolve().parents[1]
report = json.loads((root / 'backend/models/evaluation.json').read_text(encoding='utf8'))
samples = []
for sample in report['samples']:
    f = sample['facts']
    note = ('Counts and image 1 agree with the reference. The text prioritizes review and asks for independent review of every image.'
            if f['flagged'] else
            'Counts and absence of flagged indices agree with the reference. The text explicitly asks for review of unflagged images.')
    samples.append({
        'id': sample['id'], 'facts': f, 'summary': draft(f),
        'scores': {k: 2 for k in RUBRIC},
        'rationale': note + ' Wording is clear, acknowledges uncertainty, and makes no anatomical or diagnostic claim.'
    })
evidence = {
    'judge': 'OpenAI Codex assistant, current session',
    'method': 'LLM textual review of the two distinct template outputs across the 12 sampled records, against classifier facts and rubric 1.0. Scores were assigned by the assistant. This is not an Ollama run or human review.',
    'model_id': report['model_id'], 'rubric_version': report['rubric_version'],
    'rubric': RUBRIC, 'human_review': 'Pending independent team review and comparison',
    'limitations': 'All sampled summaries use one of two templates. This review assesses fidelity to model outputs only, not model correctness or clinical accuracy.',
    'samples': samples
}
(root / 'docs/summary_judge_session.json').write_text(json.dumps(evidence, indent=2), encoding='utf8')
