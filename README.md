# MEDILENS AI – WEB-BASED MEDICAL REPORT ANALYSIS

**Ashik Kumar Sahu** · B.Tech, CSE – AIML · LNCT Group, Bhopal, M.P.  
[LinkedIn](https://www.linkedin.com/in/ashiktech101/) · [GitHub](https://github.com/Ashik-Tech-101)

## Start on Windows

Extract the ZIP to a writable folder. Double-click Start.cmd and keep the terminal open. Press Ctrl+C in the terminal to stop it. Use a current Chrome or Edge browser. A standard Windows x64 CPython 3.14 installation with pip can install offline from the included wheels. Other Python versions may need internet access for compatible dependencies. The launcher installs in .runtime in this folder.

Command-line alternative: python -B launch.py --open

## Run on Streamlit

The basic Streamlit interface analyzes pasted report text or UTF-8 `.txt` files:

```powershell
python -m pip install -r requirements.txt
python -m streamlit run streamlit_app.py
```

To deploy with Streamlit Community Cloud, first push this repository to GitHub,
then create an app from that repository and set `streamlit_app.py` as the entry
point. Streamlit processes submitted report text on its hosted runtime. Use
de-identified reports only; do not submit identifying health information. This
basic interface does not include the local web app's PDF/OCR input or tracker.

## Deploy on Render

The root `render.yaml` defines a free Python web service for this Streamlit app.
In Render, create a Blueprint from this GitHub repository and deploy the
`medilens-ai` service. The free service may sleep when idle and take time to
wake. Report text is processed on the hosted service; submit de-identified text
only.

## Review documents

Use only de-identified English reports for one person at a time. The initial example is synthetic. Paste text or upload up to 12 files at once. Supported inputs are UTF-8 TXT, PDF (up to 20 pages), JPEG, PNG and WebP. Each file is limited to 20 MB and each report to 60,000 characters. Combine multiple pages of one report into a single PDF.

PDF.js reads embedded text. Tesseract.js reads printed text on images and pages without a text layer. Open PDF settings next to Try a sample and select “Read all PDF pages as scans” before uploading mixed or incomplete PDFs. OCR does not interpret the contents of X-rays, CT, MRI or symptom photos. Scans, handwriting, tables, dates, text order, units and decimal points can be misread.

1. Select each file in the upload queue. Check the text and enter or correct its date. The first YYYY-MM-DD in a file is offered as a suggestion. Pasted text defaults to today.
2. Analyze. Read the quoted passages in Conditions. Use the measurements, cause wording and chest rules tabs for additional detail. The blue illustration card shows the first direct mention. Select another direct mention under Conditions to change the image. The illustration zooms automatically unless reduced motion is enabled. Negated, family, historical and uncertain mentions stay in the results. With no direct mention the panel shows unlabeled decorative DNA. Report export remains available.
3. Add to tracker for each report you want to compare. The tracker groups direct mentions and plots a selected measurement over dates with matching units. Choose a condition to limit reports to those mentioning it in any context. The columns still count all distinct direct mentions in those reports. The history matrix distinguishes context. Select a column, point or status to inspect its report. Compare any two records or download a CSV. Explore demo opens six separate synthetic records.
4. Review, search or delete tracker records in Reports. Tab-only is the default. Optional persistent browser storage is unencrypted and specific to this browser profile and local port. Use one app instance and one tab at a time. Clear all removes tracker entries. Refresh to discard open drafts. Downloads remain on disk.

## Interpretation and technical scope

For education and research only. Neither disease nor cause can be reliably determined from text matches. Verify results against the original report with a qualified clinician. No changes to treatment should be made based on this software.

The original [ClinicalReport repository](https://github.com/VasudhaSingh22/ClinicalReport/tree/6be33ca5f2192b19e18db9fc516067bf750c99d9) is preserved in backend/. rules.py contains verbatim classifier functions. app.py runs those rules separately. The notebook's BERT question answering still requires its external model and is not part of this web interface. The original 11-label chest detector scored 0.682 macro F1 on 1,000 bundled reports. See evaluation.txt or run python -B launch.py --evaluate. These scores do not apply to the expanded matcher, OCR, context, charts or causal phrases.

extract.py uses a local index derived from the [Human Disease Ontology](https://www.disease-ontology.org/about/) (CC0 1.0, 2026-11-30 release), candidate synonyms and supplemental terms. 12,461 distinct ontology IDs are represented in the index. This is vocabulary coverage, not validated detection performance. The app uses longest phrase matching, a small alias table, context heuristics and measurement patterns. It does not infer disease from abnormal numbers. Ambiguous acronyms, uncommon phrasing, negation spanning lines and missed synonyms can lead to errors. Cause wording includes unverified statements, even when uncertain or negative. Check quoted passages. The 26 transparent 2D illustrations are AI-generated educational artwork. They have not been medically validated and may contain anatomical inaccuracies. Conditions share images by anatomical category. The local lookup uses term wording and Disease Ontology parent categories to suggest an illustration. A general cell represents unmapped terms. Associations are illustrative, may be imperfect, and do not describe the individual, a disease-specific lesion, or disease severity. The chart is a document comparison, not severity or clinical progress.

Run python -B test_extract.py for focused regression tests. The app serves static local assets and analyzes text on loopback. It does not send reports to external services or save them on the server. Links on the About page open external sites. No authentication or clinical data safeguards are provided.

## Components

Local browser assets include PDF.js, Tesseract.js, its WebAssembly core, English trained data from @tesseract.js-data/eng, Manrope and Lucide icons. See the accompanying licenses. English Punkt tokenizer files come from [NLTK data](https://github.com/nltk/nltk_data/tree/gh-pages/packages/tokenizers). Anatomy illustrations are in web/anatomy-*.png. Image controls, term associations and interactive charts are implemented in web/viewer.js, web/atlas.js and web/tracker.js.

