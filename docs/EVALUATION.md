# Evaluation and Responsible AI evidence
Official dataset repository and commit are recorded in backend/models/evaluation.json. This report contains measured held-out image-level performance only. Patient identifiers are not available; duplicate grouping is a proxy rather than proof of patient independence. An initial development grouping with dHash distance <=4 produced a single giant held-out group (3,202 images), so it was rejected as an unusably imbalanced split. Final threshold <=1 grouping produced more balanced class counts. This is an exploratory benchmark, so report final results without claiming an untouched independent clinical test. Never interpret flags as a diagnosis.

## Summary scoring
Rubric 1.0: accuracy, completeness, no invented findings, clarity, cautious wording; each 0–2. Reference is classifier output, not a new medical finding. Manually assess randomly sampled held-out summaries before using the local LLM judge. Export and retain comparison and notes. The application does not invent human or judge scores.
- Human reviewer: pending
- LLM model/version: pending
- Sample agreement: pending
- Disagreements and rubric changes: pending
- Subgroup bias: class-level metrics are provided; no scanner/population metadata.

## Testing and provenance
Six automated system tests, Vite production build, model training, held-out metric calculation, actual inference, and browser smoke test (held-out example, explanation overlay, report download, evaluation dashboard) verified locally. NIfTI/DICOM adapters require real-format testing. The local LLM judge depends on Ollama and has not been run. Use designated reviewers to check generated summaries manually. AI usage: ChatGPT generated the full-stack source, ran tests, prepared the dataset split and trained classifier. Team should audit outputs and document their own work.
