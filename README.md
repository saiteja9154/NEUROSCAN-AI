# NeuroScan AI — Full-Stack Research Studio (v2.0.0)

Local-first web application for triaging brain MRI images using a classical spatial-gradient classifier, occlusion sensitivity overlays, medical image format adapters, and rubric-based summary auditing.

> **Research use only.** Not a clinical diagnostic tool. Scores are uncalibrated classifier outputs, flags are not diagnoses, and unflagged images can still contain abnormalities. All images require independent human review. Use only approved, de-identified data.

---

## 1. Tech Stack

| Layer | Technology | Version / Constraint | Purpose |
|---|---|---|---|
| **Frontend** | React | `^19.3.1` | SPA UI (hash routing, session state, review workflow) |
| | Vite | `^6.4.6` | Dev server (`/api` proxy to `:8000`) & static production build (`frontend/dist`) |
| | Plain CSS | — | Custom studio layout, responsive sidebar, accessible controls |
| **Backend** | Python | `3.11` or `3.12` | Runtime |
| | FastAPI | `>=0.115,<1` | REST API, middleware, static bundle serving |
| | Uvicorn | `>=0.32,<1` | ASGI server bound to `127.0.0.1:8000` |
| | python-multipart | `>=0.0.18,<1` | Multipart upload parsing |
| | httpx | `>=0.27,<1` | Required for FastAPI `TestClient` |
| **ML & Imaging** | NumPy | `>=1.26,<3` | Array processing, normalization, vectorized inference |
| | Pillow | `>=10.4,<14` | Image decode, EXIF transpose, resize, PNG thumbnail encoding |
| | scikit-learn | `>=1.5,<2` | `StratifiedGroupKFold`, `StandardScaler`, `LogisticRegression` |
| | NiBabel | `>=5.2,<6` | NIfTI-1 (`.nii`, `.nii.gz`) adapter |
| | pydicom | `>=3,<4` | De-identified DICOM (`.dcm`) adapter & modality LUT |
| **LLM Judge (Optional)** | Ollama | Local (`127.0.0.1:11434`) | Optional rubric-based summary audit (default model: `qwen2.5:3b`) |
| **Storage / State** | JSON / CSV artifacts + RAM | — | No database. `classifier.json`, `evaluation.json`, `split_manifest.csv`; scans live in memory only |
| **Testing** | `unittest` + `TestClient` | Stdlib + FastAPI | Backend unit & workflow tests (`backend/tests/`) |
| | Node / Python smoke scripts | — | Frontend render & browser smoke tests (`frontend/tests/`) |

---

## 2. System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (React 19 + Vite 6)"]
        UI["7 Views: Overview · Upload · Viewer · Results · Evaluation · History · Responsible AI"]
    end

    subgraph Backend["FastAPI Server (127.0.0.1:8000)"]
        MW["Safety Middleware (TrustedHost, CORS, Local Origin, Size Guard)"]
        API["REST Endpoints (/api/*)"]
        IMG["imaging.py (JPEG/PNG/BMP/TIFF · NIfTI-1 · DICOM)"]
        CLF["classifier.py (pool-gradient-v2 · 1,542 features + 8x8 occlusion)"]
        REV["review.py (Facts · Draft Summary · Metrics · Rubric 1.0)"]
        CACHE["In-Memory Scan Cache (max 4 slots, 1h TTL)"]
        DIST["Static Frontend (frontend/dist)"]
    end

    subgraph Artifacts["Local Files"]
        MOD["models/classifier.json"]
        EVAL["models/evaluation.json"]
        MAN["models/split_manifest.csv"]
        EX["data/examples/ (4 held-out JPEGs)"]
        EVID["docs/summary_judge_session.json"]
    end

    OLL["Optional: Local Ollama (127.0.0.1:11434)"]

    UI <-->|"JSON / FormData"| MW --> API
    UI -.->|"Static assets"| DIST
    API --> IMG --> CLF
    CLF --> REV
    API <--> CACHE
    CLF <--> MOD
    API --> EVAL
    API --> EX
    API --> EVID
    API -.->|"POST /api/judge/{sample_id}"| OLL
    EVAL -.-> MAN
```

### Request & Inference Pipeline

1. **Upload / Example Load:** Files are naturally sorted by filename, checked against limits (`<=64 MiB`, `<=256` images, `<=32M` total pixels, `<=4,194,304` pixels/slice), and decoded to finite 2D grayscale `float32` arrays normalized with 1st–99th percentile clipping.
2. **Quality Checks:** Flags slices with very low contrast (`std < 0.01`) or low resolution (`min(H, W) < 64`).
3. **Feature Extraction (`pool-gradient-v2`, `N = 1,542`):**
   - `32×32` bilinear-downsampled intensity map (`1,024` features)
   - `64×64` image gradient magnitude/orientation histograms across `8×8` blocks, 8 unsigned bins `[0, π)`, L2-normalized (`512` features)
   - 5 intensity quantiles (`10%, 25%, 50%, 75%, 90%`) + standard deviation (`6` features)
4. **Classification:** Standardize with training-split mean/scale, apply linear weights + bias, clip logit to `[-60, 60]`, pass through sigmoid for an **uncalibrated score**. Flag if `score >= threshold` (`0.75`).
5. **Explainability (on demand):** `8×8` grid occlusion sensitivity — replaces each tile with the image median intensity and records `|base_score - occluded_score|`. This is model sensitivity, **not** lesion segmentation.
6. **Summary & Session Storage:** Generates a deterministic fact-grounded draft summary (`review.py`), stores raw arrays in RAM (max 4 scan slots, 30s background cleanup sweep, 1-hour expiry), and returns 640px max base64 PNG thumbnails.

---

## 3. Repository Structure

```text
NeuroScan-FullStack/
├── backend/
│   ├── main.py                      # FastAPI app, middleware, API routes, static serving
│   ├── train.py                     # Reproducible dataset ingest, dedup, split, train, eval
│   ├── evaluate_holdout.py          # Artifact consistency audit (writes docs/holdout_audit.json)
│   ├── record_codex_review.py       # Records template rubric review evidence
│   ├── requirements.txt             # Python dependency constraints
│   ├── neuroscan/
│   │   ├── classifier.py            # Feature descriptor (1,542), model loader, occlusion map
│   │   ├── imaging.py               # Decode/normalize JPEG/PNG/BMP/TIFF, NIfTI-1, DICOM
│   │   └── review.py                # Fact aggregation, draft template, metrics, Rubric 1.0 checks
│   └── tests/
│       ├── test_system.py           # Core API, model, split integrity, origin guard tests
│       └── test_upload_workflow.py  # Multi-image upload, viewer-only, low-contrast, evidence tests
├── frontend/
│   ├── index.html
│   ├── package.json                 # React 19 + Vite 6
│   ├── vite.config.js               # Dev server on 127.0.0.1:5173 proxying /api -> :8000
│   ├── dist/                        # Prebuilt production bundle served by FastAPI
│   ├── src/
│   │   ├── main.jsx                 # App shell, routing, state, API client
│   │   ├── pages.jsx                # Overview, Upload, Viewer, Results views
│   │   ├── evaluation.jsx           # Metrics, confusion matrix, predictions, rubric UI
│   │   ├── ui.jsx                   # Shared icons, navigation definitions, layout primitives
│   │   └── styles.css               # Application styling
│   └── tests/
│       ├── browser_smoke.py
│       └── render-smoke.mjs
├── data/
│   ├── README.md
│   └── examples/                    # 4 held-out JPEGs + provenance index.json
├── models/
│   ├── classifier.json              # Serialized weights, scaler stats, threshold, metadata
│   ├── evaluation.json              # Held-out & validation metrics, subgroups, 994 predictions
│   └── split_manifest.csv           # Path, class, label, SHA-256, split, duplicate_group
├── docs/
│   ├── EVALUATION.md                # Evaluation notes & provenance log
│   ├── holdout_audit.json           # Verified manifest/prediction consistency audit
│   └── summary_judge_session.json   # Recorded LLM textual review for 12 sampled summaries
├── launch.py                        # Starts uvicorn (8000 or 5173) and opens browser
├── setup.ps1                        # Creates .venv and installs backend requirements
├── start.ps1                        # Starts uvicorn on 127.0.0.1:8000
└── Start NeuroScan.cmd              # One-click Windows launcher
```

---

## 4. API Surface

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/status` | Model metadata, `model_id`, threshold, evaluation/example availability, disclaimer |
| `POST` | `/api/scans` | Multipart upload (`files[]`, `approved=true`, `view_only=false\|true`); returns scan + thumbnails + summary |
| `GET` | `/api/examples` | Lists bundled held-out examples from `data/examples/index.json` |
| `POST` | `/api/examples/{example_id}` | Runs inference on a bundled example (`glioma`, `meningioma`, `pituitary`, `notumor`) |
| `POST` | `/api/scans/{scan_id}/explain/{index}` | Computes `8×8` occlusion sensitivity heatmap for 1-based slice `index` |
| `DELETE` | `/api/scans/{scan_id}` | Deletes scan from in-memory cache immediately |
| `GET` | `/api/evaluation` | Returns `models/evaluation.json` when `model_id` matches active `classifier.json` |
| `GET` | `/api/summary-evidence` | Returns `docs/summary_judge_session.json` when `model_id` and sample drafts match |
| `POST` | `/api/judge/{sample_id}` | Sends structured facts + draft + rubric to local Ollama (`/api/generate`) |
| `GET` | `/` | Serves `frontend/dist/index.html` (assets mounted at `/assets`) |

---

## 5. Dataset, Training & Benchmark

### Dataset Provenance
- **Source:** `https://github.com/Sanvitha174/Mars-Shot-X-Dataset-.git`
- **Commit:** `35877710cd66c2dfb1cf577fdd0c3b4a61b1d083`
- **Contents:** `Training/` only — `5,712` labeled JPEGs (`glioma`: 1,321, `meningioma`: 1,339, `pituitary`: 1,457, `notumor`: 1,595).
- **Binary Mapping:** `{glioma, meningioma, pituitary} → 1` (tumor-associated), `notumor → 0`.
- **Limitation:** No patient IDs, scan IDs, orientation tags, or scanner/demographic metadata. Independence at patient or volume level cannot be established.

### Split & Model Training
- **Duplicate Grouping:** Union-find over exact normalized pixel SHA-256 and perceptual dHash (Hamming distance `<= 1`, 5 disjoint bit-bands). Distance `<= 4` was rejected after collapsing 3,202 images into a single connected component.
- **Partition:** 7-fold `StratifiedGroupKFold(random_state=42)` — 5 train folds, 1 validation fold, 1 test fold. Zero duplicate-group overlap across splits.
- **Model:** `StandardScaler` (fit on train only) → `LogisticRegression(max_iter=1200, class_weight='balanced', C=0.15, random_state=42)`.
- **Threshold:** `0.75` selected on validation F1 across 37 grid values in `[0.05, 0.95]`.
- **Active Artifact:** `model_id = aaebca86a121` (`models/classifier.json`).

### Partition & Recorded Metrics (`models/evaluation.json`)

| Split | Images | Duplicate Groups | Glioma | Meningioma | Pituitary | No Tumor |
|---|---:|---:|---:|---:|---:|---:|
| Train | 3,931 | 3,139 | 927 | 957 | 1,041 | 1,006 |
| Validation | 787 | 627 | 186 | 191 | 208 | 202 |
| Test | 994 | 225 | 208 | 191 | 208 | 387 |

| Metric | Validation (`n=787`, `t=0.75`) | Test (`n=994`, `t=0.75`) |
|---|---:|---:|
| TP / TN / FP / FN | 568 / 190 / 12 / 17 | 598 / 372 / 15 / 9 |
| Precision | 97.93% | 97.55% |
| Recall | 97.09% | 98.52% |
| F1 | 97.51% | 98.03% |
| Accuracy | 96.32% | 97.59% |

**Test Per-Class Breakdown**

| Source Class | `n` | TP | TN | FP | FN | Recall / Specificity |
|---|---:|---:|---:|---:|---:|---:|
| `glioma` | 208 | 208 | 0 | 0 | 0 | 100.00% recall |
| `meningioma` | 191 | 184 | 0 | 0 | 7 | 96.34% recall |
| `pituitary` | 208 | 206 | 0 | 0 | 2 | 99.04% recall |
| `notumor` | 387 | 0 | 372 | 15 | 0 | 96.12% accuracy |

> Verified by `backend/evaluate_holdout.py` (`docs/holdout_audit.json`): model ID matches, manifest paths unique, no duplicate group crosses splits, test labels/predictions match, metrics recomputed identically. `scan_independence_verified: false`.

---

## 6. Security, Privacy & Operational Guardrails

- **Local-only binding:** Uvicorn binds to `127.0.0.1`. `TrustedHostMiddleware` restricts hosts to `localhost`, `127.0.0.1`, `testserver`.
- **Origin & CORS:** State-changing requests with a foreign `Origin` header return `403`. CORS allows only `localhost:5173` and `127.0.0.1:5173`.
- **Response headers:** `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
- **Upload controls:** Explicit `approved=true` confirmation required, extension allowlist, `64 MiB` aggregate cap, `256` slice cap, `4,194,304` pixels/slice (`Image.MAX_IMAGE_PIXELS`), `32M` total pixels, single-frame raster enforcement, `128 MiB` decompressed NIfTI guard, and mandatory `PatientIdentityRemoved == YES` check for DICOM.
- **Data retention:** No database, no cloud calls, no analytics. Processed images reside in RAM only (4 scan slots, 1-hour TTL, explicit `DELETE` supported). Multipart parsing may transiently spool to OS temp files until closed at request end.

---

## 7. Quick Start (Windows PowerShell)

Run commands from inside `NeuroScan-FullStack/`.

### First-Time Setup
```powershell
.\setup.ps1
```
Or manually:
```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```
Use `py -3.12` if Python 3.12 is installed.

### Run the App (API + Prebuilt Frontend)
```powershell
.\start.ps1
```
Or directly:
```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
```
Open **http://127.0.0.1:8000**. (Alternative: double-click `Start NeuroScan.cmd` to auto-launch via `launch.py`.)

### Frontend Dev Mode (Optional, Hot Reload)
Keep the backend running on port `8000`, then in a second terminal:
```powershell
cd frontend
npm ci
npm run dev
```
Open **http://127.0.0.1:5173**. Use `npm.cmd` if PowerShell blocks `npm`. Rebuild the packaged UI with `npm run build`.

### Optional: Local Ollama Judge
```powershell
ollama pull qwen2.5:3b
ollama serve
$env:NEUROSCAN_OLLAMA_MODEL = "qwen2.5:3b"
```

### Verification & Retraining
Run from `NeuroScan-FullStack/`:
```powershell
# Backend tests
Push-Location backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -v
Pop-Location

# Artifact consistency audit (writes docs/holdout_audit.json)
.\.venv\Scripts\python.exe backend\evaluate_holdout.py

# Clone exact official dataset and retrain
git clone https://github.com/Sanvitha174/Mars-Shot-X-Dataset-.git data/official
git -C data/official checkout 35877710cd66c2dfb1cf577fdd0c3b4a61b1d083
.\.venv\Scripts\python.exe backend\train.py
```

---

## 8. Known Gaps & Implementation Plan

### Current Known Issues (Immediate Fixes)
1. **Ollama judge UI wiring:** `POST /api/check-summary/{sample_id}` (local rules) and `POST /api/judge/{sample_id}` (Ollama) are both implemented in `backend/main.py`, but the Evaluation UI currently triggers only local rules. Expose Ollama judge as an explicit option in `evaluation.jsx`.
2. **Human & Ollama rubric evaluation pending:** `docs/summary_judge_session.json` contains a recorded assistant textual review of the 12 sampled template drafts — not an Ollama run or human review. Complete manual scoring + local Ollama run and commit results.
3. **Adapter verification:** NIfTI-1 and DICOM decoding paths are implemented but untested against real official volumetric scans.

### Execution Plan

| Phase | Scope | Concrete Deliverables | Exit Criteria |
|---|---|---|---|
| **Phase 1 — Stability & Wiring** | Finish remaining UI/CI wiring | Expose Ollama judge action alongside local checks in `evaluation.jsx`; add CI test workflow | All `unittest` & `render-smoke.mjs` checks pass; zero dead UI requests |
| **Phase 2 — Responsible AI & Rubric Audit** | Complete human + LLM evaluation loop | Independent team scoring of all 12 sampled summaries on Rubric 1.0; run Ollama (`qwen2.5:3b`); log agreement/disagreements & rubric diffs in `docs/EVALUATION.md`; export session JSON | Human, local-rules, and Ollama scores recorded and compared for active `model_id` |
| **Phase 3 — Format Validation & UX** | Validate volumetric medical inputs | Acquire approved de-identified NIfTI-1 and DICOM test fixtures; verify orientation/windowing/compressed DICOM handling; add automated tests; surface per-slice error details & batch progress | JPEG, PNG, NIfTI-1 (`.nii`/`.nii.gz`), and DICOM (`.dcm`) pass automated decode + inference tests |
| **Phase 4 — Modeling & Calibration** | Upgrade generalization beyond JPEG baseline | Obtain dataset with verified patient/scan IDs & scanner metadata; replace duplicate-proxy split with true patient-level split; benchmark CNN/vision-backbone transfer learning against `pool-gradient-v2`; apply probability calibration (Platt/isotonic) & subgroup bias reporting | Patient-disjoint test report with calibrated probabilities, AUC/ROC/PR curves, and error analysis |
| **Phase 5 — Packaging & Operational Readiness** | Reproducible deployment & documentation | Dockerize optional local stack; pin exact lockfile versions; document team commits, architecture decisions, and demo script; add automated security/input-fuzz tests | Clean one-command setup on fresh machine; full reproducibility verified from git tag |

---

## 9. Troubleshooting

| Issue | Fix |
|---|---|
| `Model unavailable` (503) | Ensure `models/classifier.json` exists and matches `VERSION='pool-gradient-v2'`. |
| Port `8000` busy | Stop the previous Uvicorn/NeuroScan process; Vite proxy expects `127.0.0.1:8000`. |
| PowerShell blocks `npm` | Run `npm.cmd ci` / `npm.cmd run dev` instead of `npm`. |
| Ollama judge returns `503` | Confirm Ollama is running on `127.0.0.1:11434` and the model in `NEUROSCAN_OLLAMA_MODEL` is pulled. |
| DICOM rejected | Only uncompressed/supported monochrome DICOMs with tag `PatientIdentityRemoved = YES` are accepted. |
| Missing `frontend/dist` | Run `npm run build` inside `frontend/`, then restart the backend. |
