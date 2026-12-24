import io
import unittest
from unittest.mock import patch

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from main import app, ROOT, model
from neuroscan.imaging import decode
from neuroscan.review import draft, facts


class UploadWorkflowTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_manual_multi_image_analysis(self):
        names = ['glioma', 'notumor', 'pituitary']
        files = [('files', (name + '.jpg', (ROOT / 'backend/data/examples' / (name + '.jpg')).read_bytes(), 'image/jpeg')) for name in names]
        response = self.client.post('/api/scans', files=files, data={'approved': 'true', 'view_only': 'false'})
        self.assertEqual(response.status_code, 200, response.text)
        scan = response.json()
        self.assertEqual(scan['facts']['analyzed'], 3)
        self.assertEqual(scan['facts']['flagged'] + scan['facts']['unflagged'], 3)
        classifier = model()
        for row, name in zip(scan['slices'], sorted(names)):
            raw = (ROOT / 'backend/data/examples' / (name + '.jpg')).read_bytes()
            expected = classifier.score(decode(name + '.jpg', raw)[0])
            self.assertAlmostEqual(row['score'], expected)
            self.assertEqual(row['flag'], expected >= classifier.threshold)
        self.assertIn('3 of 3 images scored', scan['summary'])
        self.client.delete('/api/scans/' + scan['id'])

    def test_viewer_only_is_explicit(self):
        raw = (ROOT / 'backend/data/examples/notumor.jpg').read_bytes()
        response = self.client.post('/api/scans', files={'files': ('image.jpg', raw, 'image/jpeg')}, data={'approved': 'true', 'view_only': 'true'})
        self.assertEqual(response.status_code, 200)
        scan = response.json()
        self.assertIsNone(scan['slices'][0]['score'])
        self.assertIn('No model assessment', scan['summary'])
        self.client.delete('/api/scans/' + scan['id'])

    def test_missing_model_is_reported(self):
        raw = (ROOT / 'backend/data/examples/notumor.jpg').read_bytes()
        with patch('main.model', return_value=None):
            response = self.client.post('/api/scans', files={'files': ('image.jpg', raw, 'image/jpeg')}, data={'approved': 'true'})
        self.assertEqual(response.status_code, 503)
        self.assertIn('Model unavailable', response.json()['detail'])

    def test_low_contrast_is_disclosed(self):
        data = io.BytesIO()
        Image.fromarray(np.zeros((80, 80), dtype=np.uint8)).save(data, format='PNG')
        response = self.client.post('/api/scans', files={'files': ('blank.png', data.getvalue(), 'image/png')}, data={'approved': 'true'})
        self.assertEqual(response.status_code, 200)
        scan = response.json()
        self.assertTrue(scan['slices'][0]['quality_notes'])
        self.client.delete('/api/scans/' + scan['id'])

    def test_summary_limits_long_flag_list(self):
        summary = draft(facts([True] * 30))
        self.assertIn('30 flagged', summary)
        self.assertIn('10 more', summary)
        self.assertIn('cannot establish a diagnosis', summary)

    def test_recorded_llm_evidence_matches_current_summaries(self):
        evidence = self.client.get('/api/summary-evidence').json()['evidence']
        evaluation = self.client.get('/api/evaluation').json()['evaluation']
        self.assertIsNotNone(evidence)
        self.assertEqual(evidence['model_id'], evaluation['model_id'])
        current = {s['id']: s['summary'] for s in evaluation['samples']}
        for sample in evidence['samples']:
            self.assertEqual(sample['summary'], current[sample['id']])
            self.assertTrue(all(v in (0, 1, 2) for v in sample['scores'].values()))


if __name__ == '__main__':
    unittest.main()
