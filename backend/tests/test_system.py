import unittest,csv
import numpy as np
from fastapi.testclient import TestClient
from main import app,ROOT,model,SCANS
from neuroscan.classifier import descriptor,N
from neuroscan.review import facts,draft,metrics
class Checks(unittest.TestCase):
    def setUp(self):self.client=TestClient(app)
    def test_model(self):
        self.assertEqual(descriptor(np.ones((64,64),dtype=np.float32)).shape,(N,))
        self.assertEqual(model().meta['commit'],'35877710cd66c2dfb1cf577fdd0c3b4a61b1d083')
        self.assertTrue(self.client.get('/api/status').json()['evaluation_available'])
    def test_example_explanation_and_delete(self):
        maps=[]
        for example_id in ('glioma','meningioma','pituitary','notumor'):
            r=self.client.post('/api/examples/'+example_id);self.assertEqual(r.status_code,200);s=r.json()
            self.assertEqual(s['facts']['analyzed'],1);self.assertIsInstance(s['slices'][0]['flag'],bool)
            response=self.client.post(f"/api/scans/{s['id']}/explain/1");self.assertEqual(response.status_code,200)
            h=np.asarray(response.json()['heat']);self.assertEqual(h.shape,(16,16));self.assertTrue(np.isfinite(h).all());self.assertGreater(float(h.max()),0)
            maps.append(h)
            # Confirm the strongest displayed tile equals a fresh occlusion measurement
            # from the exact same model and held-out source image.
            idx=np.unravel_index(int(np.argmax(h)),h.shape)
            scan=SCANS[s['id']];a=scan['images'][0];grid=16
            yy=np.linspace(0,a.shape[0],grid+1,dtype=int);xx=np.linspace(0,a.shape[1],grid+1,dtype=int)
            masked=a.copy();masked[yy[idx[0]]:yy[idx[0]+1],xx[idx[1]]:xx[idx[1]+1]]=np.median(a)
            expected=abs(scan['model'].score(a)-scan['model'].score(masked))
            self.assertAlmostEqual(float(h[idx]),expected,places=5)
            if example_id=='glioma':
                self.assertEqual(self.client.delete('/api/scans/'+s['id']).status_code,200)
                self.assertEqual(self.client.post(f"/api/scans/{s['id']}/explain/1").status_code,404)
        self.assertEqual(len({m.tobytes() for m in maps}),4)
    def test_upload(self):
        data=(ROOT/'backend/data/examples/notumor.jpg').read_bytes()
        f={'files':('image.jpg',data,'image/jpeg')}
        self.assertEqual(self.client.post('/api/scans',files=f,data={'approved':'false'}).status_code,400)
        r=self.client.post('/api/scans',files=f,data={'approved':'true','view_only':'true'});self.assertEqual(r.status_code,200)
        self.assertIsNone(r.json()['slices'][0]['flag'])
        self.assertEqual(self.client.post('/api/scans',files={'files':('bad.exe',b'x')},data={'approved':'true'}).status_code,400)
    def test_metrics_integrity(self):
        e=self.client.get('/api/evaluation').json()['evaluation'];d=e['details']
        self.assertEqual(metrics([x['label'] for x in d],[x['flag'] for x in d]),e['metrics'])
        self.assertEqual(e['model_id'],model().id)
        groups={}
        with (ROOT/'backend/models/split_manifest.csv').open(encoding='utf8',newline='') as f:
            for r in csv.DictReader(f):
                key=r['duplicate_group'];self.assertTrue(key not in groups or groups[key]==r['split']);groups[key]=r['split']
    def test_summary(self):
        f=facts([True,False,None]);self.assertEqual(f['flagged_indices'],[1]);self.assertIn('2 of 3',draft(f))
    def test_origin(self):
        self.assertEqual(self.client.post('/api/examples/glioma',headers={'Origin':'https://example.com'}).status_code,403)
if __name__=='__main__':unittest.main()
