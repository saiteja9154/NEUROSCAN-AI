# NeuroScan AI — Full-stack v2
React 19 + Vite 6 frontend, FastAPI backend, NumPy/Pillow/scikit-learn model, medical image adapters, and local Ollama judge integration. The trained model, real evaluation results, split manifest, and four official held-out examples are included. The browser build is also included, so running the packaged release does not require Node.js. Use only organizer-approved de-identified data. This is not a clinical diagnosis tool.

## 1. Run on Windows
Install **Python 3.11 or 3.12**, VS Code, and optionally Node.js 20+ or 22 LTS and Git for development/retraining. Extract the ZIP using Windows Explorer. Open the extracted folder that directly contains `backend`, `frontend`, `models`, and this README. If Explorer created two nested folders, open the inner one. In VS Code use Terminal > New Terminal (PowerShell).

From the project root:
```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
```
Use `py -3.12` if that is your installed version. No activation or PowerShell policy changes needed. Open **http://127.0.0.1:8000**. Click Upload MRI and open a held-out example. The bundled weights run immediately without an API key or downloading the entire dataset.

## 2. Frontend development (optional)
Stop the server with Ctrl+C if desired, then restart it as above. In a second VS Code terminal:
```powershell
cd frontend
npm ci
npm run dev
```
Open http://127.0.0.1:5173. Vite proxies /api to local port 8000. To rebuild the packaged frontend: `npm run build`, then restart backend. The source is in frontend/src. Do not expose these services to public networks.

## 3. Official dataset and reproducible training
Official source: https://github.com/Sanvitha174/Mars-Shot-X-Dataset-.git
Verified commit: 35877710cd66c2dfb1cf577fdd0c3b4a61b1d083.
Repository has only Training folders: glioma (1,321), meningioma (1,339), pituitary (1,457), notumor (1,595), total 5,712 labeled JPEGs. The first three are mapped to tumor-associated=1 and notumor=0. These are image-level class labels, **not confirmed volume-level or slice-level abnormality annotations**. The source does not provide verified patient grouping, clinical annotations, orientation or scanner metadata. The trained model does not detect every type of abnormality.

The full raw dataset is not duplicated in the ZIP. Four held-out examples are bundled with their original paths and repository commit. To download the exact dataset (Git required) and reproduce the model:
```powershell
git clone https://github.com/Sanvitha174/Mars-Shot-X-Dataset-.git data/official
git -C data/official checkout 35877710cd66c2dfb1cf577fdd0c3b4a61b1d083
.\.venv\Scripts\python.exe backend\train.py
```
The training script expects data/official/Training/{glioma,meningioma,pituitary,notumor}. It writes models/classifier.json, split_manifest.csv and evaluation.json. It never downloads unofficial datasets. Reload the browser after retraining; server loads model when a new scan is analyzed. The included examples and tests refer to the bundled split, so when changing the dataset or split regenerate the examples and review test expectations.

### Model and benchmark
32×32 spatial intensity features, 64×64 image gradient histograms, and intensity distribution features are standardized on training only. Logistic regression with class weighting produces an uncalibrated score. The flag threshold is selected on validation F1. Occlusion sensitivity measures the absolute score change after replacing an image tile with the median intensity; it is not segmentation or a lesion locator.

Exact normalized pixel duplicates and perceptual dHash distance <=1 are grouped before splitting; 7 stratified group folds, five training, one validation and one test. An initial development split using distance <=4 formed one giant connected duplicate group and was discarded; the final split is exploratory, not an externally locked clinical test. Similar images beyond that threshold or patients may still overlap. No claim of independence at patient or scan level is possible. Train 3,931; validation 787; test 994 images. See models/evaluation.json for exact counts, confusion matrix, class-level metrics, predictions, samples, model ID, threshold and source metadata.

## 4. Application features
- Overview and status, upload, viewer, flag navigation, model explanation, human review, JSON report export, temporary scan history, evaluation dashboard, and Responsible AI.
- Upload a single approved image, ordered slice series, NIfTI-1 volume, or explicitly de-identified DICOM. Verify actual file order; no anatomical orientation inference. Official JPEG images are the validated input format. NIfTI and DICOM adapters are implemented but not verified against official volume data, and model accuracy on those formats is unknown. Select viewer-only for unsupported acquisition protocols.
- Limits: 64 MiB aggregate upload, 256 images, 32 million total pixels, individual images up to 2048×2048 equivalent area. Four scan slots and one-hour cache expiry. Uploaded multipart data can temporarily spool to OS temp files while parsed; those are closed after request. Processed images are kept in RAM only. No permanent database, no third-party analytics, no public hosting. Browser refresh removes UI session history; server cache expires. Never upload private clinical data, including burned-in identifiers.
- Summary uses actual classifier outputs; no unsupported medical statements. Human approval is session review, not a clinical decision. Confidence is not a calibrated probability.
- Evaluation dashboard displays actual model metrics, TP/FP/FN/TN and per-class accuracy, per-image predictions, filters, summary rubric, comparison and export. Demographic/scanner bias cannot be assessed because metadata is unavailable.

## 5. Summary judge and manual evaluation
The classifier and summary generator work offline. Ollama is **optional to launch**, but required to complete automated LLM rubric evaluation. Install Ollama and run:
```powershell
ollama pull qwen2.5:3b
ollama serve
```
If already running, skip serve. The local model name can be set before backend startup:
```powershell
$env:NEUROSCAN_OLLAMA_MODEL = "qwen2.5:3b"
```
Open Evaluation and choose a held-out summary. Manually score all 5 rubric criteria 0=fail, 1=partial, 2=pass; then run judge and compare. Document disagreement and proposed rubric changes; export JSON before closing browser. Judge receives structured facts and draft only, not images or patient data. It checks faithful reporting, not clinical accuracy. Human and LLM results are not fabricated or pre-filled. If changing rubric, update backend/neuroscan/review.py and version in train.py/main.py; regenerate evidence, and reassess manual and judge ratings. Document versions and before/after results in docs/EVALUATION.md.

## 6. Test
From project root:
```powershell
cd backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -v
cd ..
```
Tests cover model load, held-out example inference, heatmap, deletion, upload validation, viewer-only path, metric recomputation, split-group integrity, and local origin checks. Frontend production build and browser smoke test verified (official held-out example, explanation overlay, report download, evaluation dashboard). Ollama integration requires a running local model; manual rubric scores require a human. No clinical validation or patient-level review was completed.

## 7. Troubleshooting
- Missing requirements: ensure VS Code folder has backend/requirements.txt. Run commands from project root.
- Missing Python: install Python 3.11/3.12 and reopen terminal.
- Port 8000 busy: stop old NeuroScan server and run again; dev proxy expects port 8000.
- Model missing: ensure models/classifier.json is extracted. The included model is loaded without retraining.
- NIfTI/DICOM error: check file type, dimensions and de-identification. Compressed DICOM may need additional decoder plugins.
- Git clone fails: check network and repository permissions; do not bypass TLS validation.
- Missing judge: run Ollama and pull the configured model.
- Windows npm script blocked: use npm.cmd ci / npm.cmd run dev.

## 8. Hackathon submission
Start/commit actual team contributions in the real event GitHub history, preserve the 4–5 member team rules and Day 2 demo video. AI-generated starter code and tests must be reviewed and verified by the team. Do not fabricate commits or claim clinical accuracy. Complete manual and LLM judge evaluation before claiming all hackathon testing requirements are met.
