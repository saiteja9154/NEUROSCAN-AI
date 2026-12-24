# NeuroScan AI — Project Description

**Team:** AI-TEAM-089  
**Domain:** Artificial Intelligence  
**Project type:** Local-first MRI research review prototype  
**Repository:** [github.com/saiteja9154/NEUROSCAN-AI](https://github.com/saiteja9154/NEUROSCAN-AI)

## Problem

Brain MRI studies can contain many images. Reviewing a series and keeping model outputs, image context, and reviewer notes together can be time-consuming. A score by itself is also difficult to interpret: reviewers need to inspect the source image and understand what the model output does and does not mean.

## Our solution and how AI is used

NeuroScan AI is a local web application for organizing research MRI review. A reviewer can open a bundled example or import approved, de-identified image files; move through images in a viewer; inspect model scores and threshold-based flags; request an occlusion sensitivity map; review a generated summary; record notes; and open the model evaluation dashboard.

The classifier is a classical scikit-learn pipeline. It normalizes image inputs, extracts a 1,542-value descriptor made from downsampled intensity values, spatial-gradient histograms, and intensity statistics, then applies a standardized logistic regression model. It returns an **uncalibrated score**. At the configured threshold of 0.75, the application marks an image for review. The score is not a probability of disease, and the flag is not a diagnosis.

The sensitivity feature masks tiles in an 8-by-8 image grid and measures changes in the model score. This helps inspect model behavior; it does not locate or segment a lesion. The application also generates a deterministic draft summary from model outputs. An optional local Ollama integration can audit summaries, but it is not necessary for the main workflow and has not been run for the recorded evidence.

## What is novel about the project

The project combines image import, per-image review, score inspection, model sensitivity, reviewer notes, and evaluation evidence in one local-first workflow. It makes important limits visible in the interface: scores are uncalibrated, flags require human review, sensitivity maps are not lesion maps, and benchmark results are image-level. It also includes viewer-only import so images can be inspected without running the classifier.

This is a workflow and transparency contribution, not a claim of a new medical imaging algorithm or clinically validated diagnostic performance.

## Benefits for users

- Reviewers can navigate a series and connect each model output to its original image.
- Flagged images are easy to find and return to for closer inspection.
- The sensitivity view offers a limited check of how tile masking affects a score.
- Review notes and completion status can be recorded for the current session.
- Evaluation screens expose aggregate metrics, class-level results, and individual held-out predictions.
- The app runs locally and stores scans temporarily in memory rather than in a cloud database.

## Testing and evaluation

The bundled dataset contains 5,712 labeled JPEG images from four source classes. For the binary task, glioma, meningioma, and pituitary examples are grouped as tumor-associated, while no-tumor examples form the negative class. The recorded split has 3,931 training images, 787 validation images, and 994 test images. Duplicate grouping was used to reduce near-duplicate overlap between splits, but the dataset does not provide verified patient or scan identifiers.

At the 0.75 threshold, the recorded 994-image test split reports:

| Measure | Result |
|---|---:|
| Precision | 97.55% |
| Recall | 98.52% |
| F1 | 98.03% |
| Accuracy | 97.59% |
| True positives / true negatives | 598 / 372 |
| False positives / false negatives | 15 / 9 |

These results describe this held-out image split only. They are exploratory and do not establish patient-level independence or clinical performance. The project records automated backend workflow tests, frontend build and smoke checks, actual inference, and an artifact consistency audit. NIfTI and DICOM adapters still need testing with approved real-format volumetric fixtures. Human scoring of sampled summaries is pending.

## Risks, limitations, and safeguards

- **Not for clinical diagnosis:** the app is for research use only. A clinician must not use a flag as a diagnosis or treat an unflagged image as proof of no abnormality.
- **Uncalibrated scores:** scores are classifier outputs, not calibrated probabilities.
- **No lesion localization:** occlusion sensitivity shows score changes under tile masking; it is not a segmentation or localization method.
- **Dataset limits:** there are no patient IDs, scanner details, or demographic metadata. Duplicate grouping is only a proxy for patient independence. The data comes from image-level JPEG examples, not a verified patient-level clinical cohort.
- **Format verification:** real NIfTI and DICOM inputs have not yet been validated end to end. Use approved, de-identified inputs and verify slice order.
- **Data handling:** the app binds locally and keeps scans temporarily in process memory, with limited session slots and expiry. It has no database or analytics. Users must check for burned-in identifiers and remove scans when finished.
- **Summary audit status:** the local LLM judge is optional and not run in the recorded evidence. Independent human review of sampled summaries remains pending.

## Roadmap

1. Validate the workflow with approved NIfTI and DICOM fixtures and document orientation, windowing, and per-slice errors.
2. Obtain a dataset with verified patient or scan IDs and scanner metadata, then evaluate with patient-disjoint splits.
3. Compare the current baseline with suitable image models and assess score calibration, subgroup performance, and error patterns.
4. Complete independent human and local-LLM summary rubric reviews, recording agreement and disagreements.
5. Improve reproducible setup, automated security and input testing, and deployment documentation.

## Repository and project history

Source code, model artifacts, documentation, and repository commit history are available at the project repository:

[https://github.com/saiteja9154/NEUROSCAN-AI](https://github.com/saiteja9154/NEUROSCAN-AI)

The event submission should link to the repository history associated with the team’s hackathon work. Confirm that the intended commits and project files are visible in the public repository before submitting the link.
