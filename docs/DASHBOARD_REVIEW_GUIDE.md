# NeuroScan dashboard review guide

## Purpose

Use this guide to demonstrate the seven workspace views in order. The app is a local research review tool. It does not make clinical diagnoses. Use approved, de-identified images and independently inspect every image.

## Suggested walkthrough

### 1. Overview

**Show:** workspace status, active scan summary, image counts, and shortcuts.

**Say:** “This is the session entry point. It shows the active scan and the number of images, analyzed images, and flags. I’ll use the other views to inspect the underlying images and outputs.”

**Demonstrate:** With a scan loaded, open Scan history and MRI viewer from the shortcuts. Without a scan, choose Import MRI.

### 2. Upload MRI / Import MRI series

**Show:** bundled held-out examples and file import controls.

**Say:** “I can load a bundled example or import approved, de-identified images. The viewer-only option skips model scoring. The interface accepts common raster images, NIfTI, and DICOM, subject to its input checks.”

**Demonstrate:** For a review demo, open one bundled example. If importing a file, confirm permission and de-identification, verify slice order after loading, and use viewer-only when scoring is not needed.

### 3. MRI viewer

**Show:** original image, image navigation, score and threshold, then sensitivity comparison.

**Say:** “This view moves through the images in the series. The score is an uncalibrated model output; a flag means the score meets or exceeds the displayed threshold. Sensitivity shows how masking image tiles changes the score. It is not a lesion outline or diagnosis.”

**Demonstrate:** Move between images, open Compare sensitivity, and inspect both panes. Point out whether the current image is flagged or unflagged. The screenshot’s 0.916 score exceeds its 0.75 threshold and is flagged for review.

### 4. Analysis results

**Show:** counts, generated summary, per-image queue, and independent review controls.

**Say:** “Results aggregate model outputs for this scan and provide a queue to open each image. The summary is generated from model outputs, so it still needs independent review. I can record review notes and mark that I reviewed all images.”

**Demonstrate:** Open the first flagged image, return to results, add non-identifying notes, mark independent review when completed, save the session review, and show JSON/PDF export controls.

### 5. Evaluation

**Show:** benchmark metrics, confusion matrix, split counts, class performance, and detail tabs.

**Say:** “These are held-out image-level results at the model’s selected threshold. Precision, recall, F1, and accuracy summarize different aspects of performance. The confusion matrix exposes false positives and false negatives; the prediction and method tabs let me inspect records and provenance.”

**Demonstrate:** Open Predictions and filter to false negatives or false positives; then show Method and the summary review rubric. Export evidence if needed.

**Review caveat:** The benchmark has no verified patient IDs, so patient-level independence is not established. It is exploratory image-level evidence, not clinical validation. The summary rubric’s human review is pending; the recorded LLM review must not be described as a live Ollama run.

### 6. Scan history

**Show:** scans held in the current browser session, image counts, status, and open/remove actions.

**Say:** “History lists temporary session scans and their review status. The app keeps scans in local memory temporarily; this is not a permanent patient record.”

**Demonstrate:** Reopen a scan and point out its status. Use Remove or Clear all only if you intend to discard those session scans.

### 7. Responsible AI

**Show:** intended use, model limitations, data handling, and evaluation scope.

**Say:** “This view states the guardrails: research use only, no diagnosis or lesion localization, approved de-identified data, and independent review. The evaluation is image-level; patient-level independence and clinical performance have not been established.”

## Review-ready claims

- The model returns an **uncalibrated score**, not a probability of disease.
- A flag is a threshold-based review prompt, not a diagnosis.
- Sensitivity maps measure score change under tile masking; they do not localize abnormal tissue.
- Test metrics describe the recorded image-level held-out split only. Do not generalize them to patients, scanners, or clinical populations.
- NIfTI and DICOM support is implemented, but real-format adapter verification remains an open gap.
- Scans are held temporarily in process memory; use approved, de-identified research images only.

## Review close

“The dashboard supports structured research review: import, inspect, compare model sensitivity, review outputs, and record a human check. Every image needs independent review, and the current evidence does not establish clinical performance.”
