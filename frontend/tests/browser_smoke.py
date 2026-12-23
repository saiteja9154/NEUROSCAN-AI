"""Optional browser check: pip install playwright, playwright install chromium.
Set CHROMIUM_PATH to use an alternate Chromium executable. Run from project root."""
from playwright.sync_api import sync_playwright
import subprocess,sys,time,os
from pathlib import Path
root=Path(__file__).resolve().parents[2]
proc=subprocess.Popen([sys.executable,'-m','uvicorn','main:app','--app-dir',str(root/'backend'),'--host','127.0.0.1','--port','8000'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(2)
 with sync_playwright() as p:
  options={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
  if os.getenv('CHROMIUM_PATH'):options['executable_path']=os.getenv('CHROMIUM_PATH')
  b=p.chromium.launch(**options)
  pg=b.new_page(viewport={'width':1440,'height':1000});pg.set_default_timeout(15000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('http://127.0.0.1:8000');pg.get_by_role('heading',name='Review workspace').wait_for();pg.get_by_text('● Model ready').wait_for()
  pg.get_by_role('button',name='+ New review').click();pg.get_by_role('button',name='glioma Open held-out example').click()
  pg.get_by_role('heading',name='MRI viewer').wait_for();pg.get_by_role('button',name='Show model explanation').click();pg.get_by_role('button',name='Hide explanation').wait_for()
  pg.get_by_role('button',name='Analysis results →').click();pg.get_by_role('heading',name='AI-assisted draft summary').wait_for()
  with pg.expect_download() as d:pg.get_by_role('button',name='Download review report ↓').click()
  assert d.value.suggested_filename=='NeuroScan-review.json'
  pg.get_by_role('button',name='▥ Evaluation').click();pg.get_by_role('heading',name='Confusion matrix').wait_for()
  if os.getenv('SCREENSHOT_PATH'):pg.screenshot(path=os.getenv('SCREENSHOT_PATH'),full_page=False)
  assert not errs,errs
  print('Browser workflow passed: model, examples, explanation, report and evaluation.')
  b.close()
finally:proc.terminate();proc.wait()
