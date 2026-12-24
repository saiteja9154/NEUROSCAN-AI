# Three-person NeuroScan project video script

**Target runtime:** 5 minutes 30 seconds at a clear, steady pace.  
**Roles:** Speaker 1 leads and explains most of the project. Speakers 2 and 3 cover results, evaluation, safeguards, roadmap, and closing.  
**Before recording:** Start the local app, load one bundled held-out example, and begin on Overview. Use the bundled example rather than a personal scan. Let the sensitivity overlay load before continuing. Replace the bracketed names below.

## Full talkable script and screen directions

### 0:00–0:25 | Speaker 1 — Greeting and team introduction

**Screen:** Overview page. Show the NeuroScan name and workspace.

“Hi everyone. We are Team [team name], and this is our project, NeuroScan AI. I’m [name], and I’ll introduce the problem, explain our technology, and demonstrate how the application works. My teammates [name] and [name] will then explain the results, evaluation, safeguards, and next steps. Thank you for taking the time to review our project.”

### 0:25–1:00 | Speaker 1 — Problem and solution

**Screen:** Point to the Overview page, then show the active scan panel.

“Brain MRI studies can contain many images. Reviewing a series takes time, and a model score alone does not show a reviewer how to inspect the image or record a decision. NeuroScan brings image import, image-by-image viewing, model outputs, review notes, and evaluation information into one workspace. The goal is to support a structured research review workflow. It is not intended to diagnose a patient or replace a qualified reviewer.”

### 1:00–1:45 | Speaker 1 — Technology stack and architecture

**Screen:** Show a short technology slide, or keep Overview open and point to the labelled stack in your narration.

“The frontend is a single-page application built with React. Vite runs the development server and builds the frontend, and plain CSS provides the layout and responsive styling. The backend is written in Python, using FastAPI for the API and Uvicorn to serve it locally. The browser communicates with the backend through API requests.

“NumPy supports array processing, and Pillow handles common image decoding and resizing. Scikit-learn runs our classical classifier. NiBabel and pydicom provide adapters for NIfTI and DICOM files. The current model and evaluation evidence are stored as local JSON and CSV artifacts. There is no database; scans are kept temporarily in application memory. Ollama is an optional local tool for auditing generated summaries, not a requirement for the main workflow.”

### 1:45–2:25 | Speaker 1 — Import and safety checks

**Screen:** Click Upload MRI. Point to bundled examples, file picker, approval checkbox, and Viewer only toggle. Open a bundled held-out example.

“On the Upload MRI page, we can open one of the bundled held-out examples or select our own approved, de-identified research images. Supported inputs include common image files, NIfTI, and DICOM, subject to the application’s input checks. The user confirms that files are permitted and do not contain personal identifiers. Viewer-only mode opens images without model scoring.

“For this demonstration, I’m choosing a bundled example. That gives us a repeatable walkthrough without showing anyone’s private scan. After import, we check that the displayed images are in the expected order before reviewing them.”

### 2:25–3:20 | Speaker 1 — MRI viewer and model sensitivity

**Screen:** Show the viewer. Point out image count, image, score, threshold, and status. Move to another image and back. Select Compare sensitivity and wait for it to finish.

“This is the MRI viewer. The controls move through the image series, and the filmstrip gives us another way to select an image. The assessment panel shows the current image’s status, model score, and threshold. In this example, a score at or above the threshold is marked ‘Flagged for review.’ An unflagged result also needs review; it does not prove the image is normal.

“The score is an uncalibrated classifier output, so we do not describe it as a probability of disease. When I select Compare sensitivity, the app compares the original image with a sensitivity view. Internally, it masks image tiles and measures how the model score changes. This helps us inspect model behavior. It does not segment a lesion, identify abnormal tissue, or establish a diagnosis.”

### 3:20–3:55 | Speaker 1 — Results and review record

**Screen:** Click Analysis results. Show counts, generated summary, image queue, note field, and export buttons.

“The Analysis results page summarizes how many images were loaded, analyzed, flagged, and unflagged. The image review queue lets us return to any image in the viewer. The generated summary is based on model outputs, so it needs human review. A reviewer can enter notes, mark that all images were independently reviewed, and save a session review. The page also provides JSON and PDF export options.”

### 3:55–4:25 | Speaker 2 — Evaluation dashboard

**Screen:** Open Evaluation. Show the banner, metric cards, and confusion matrix.

“The Evaluation dashboard presents precision, recall, F1 score, and accuracy. The confusion matrix makes false positives and false negatives visible alongside correct predictions. The dashboard also shows performance by source class and the dataset partitions. These measures help us describe this model’s recorded performance, but they do not guarantee how it will perform on a new hospital, scanner, or patient population.”

### 4:25–4:55 | Speaker 2 — Prediction and method details

**Screen:** Open Predictions and select a filter, then Method. Briefly show Summary review if time permits.

“The Predictions tab lists held-out image-level outputs, and we can filter for true positives, true negatives, false positives, or false negatives. The Method tab provides benchmark and dataset information. The Summary review tab shows rubric checks for generated summaries. The recorded LLM review evidence is not a live Ollama run, and independent human summary scoring is still pending.”

### 4:55–5:20 | Speaker 3 — History, safeguards, and limitations

**Screen:** Show Scan history, then Responsible AI.

“Scan history shows scans in the current session and their status. These are temporary in-memory scans, not permanent patient records. Responsible AI explains the intended research use, model limits, data handling, and evaluation scope. Use approved, de-identified images and independently review every image. The benchmark has no verified patient identifiers, so patient-level independence has not been established. Clinical performance has not been established either.”

### 5:20–5:45 | Speaker 3 — Roadmap and close

**Screen:** Keep Responsible AI visible, then return to Overview for the final frame.

“Our next steps are to evaluate on data with verified patient-level separation, test NIfTI and DICOM adapters on approved real-format examples, assess score calibration and subgroup performance, and complete independent summary review. NeuroScan currently demonstrates a structured local research workflow for importing images, inspecting model outputs, recording a human review, and examining benchmark evidence. Thank you for watching our demonstration, and thank you to the Mars Shot X Hackathon organizers.”

## Recording checklist

- Aim for 5 minutes 30 seconds; rehearse once and keep transitions brief.
- Replace `[team name]` and both `[name]` placeholders.
- Speaker 1 has the largest portion and performs the live import, viewer, sensitivity, and results walkthrough.
- Use the bundled example and avoid exposing personal files or identifiers.
- Do not call the score a disease probability, a flag a diagnosis, or the sensitivity view a tumor location.
- Do not claim patient-level or clinical validation. The evaluation is image-level and patient-level independence is unverified.
- Describe Ollama as optional; do not claim it ran unless it actually has.
- After recording, upload the video to YouTube as Public or Unlisted. Put the link in a Google Doc named `AI-TEAM-089 – YouTube Link` in the team folder.
