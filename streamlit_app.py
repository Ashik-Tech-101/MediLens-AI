import os
import shutil
import tempfile
from pathlib import Path

import streamlit as st


st.set_page_config(page_title="MEDILENS AI", page_icon="🩺", layout="wide")


@st.cache_resource
def prepare_nltk_data():
    source = Path(__file__).resolve().parent / "data" / "tokenizers" / "punkt_tab"
    data_dir = Path(tempfile.mkdtemp(prefix="medilens-nltk-"))
    os.chmod(data_dir, 0o700)
    shutil.copytree(source, data_dir / "tokenizers" / "punkt_tab")
    for path in data_dir.rglob("*"):
        os.chmod(path, 0o700 if path.is_dir() else 0o600)
    os.environ["MEDILENS_NLTK_DATA"] = str(data_dir)
    return data_dir


prepare_nltk_data()

from app import analyze
from extract import extended


st.title("MEDILENS AI")
st.caption("Medical report text analysis for education and research.")
st.warning(
    "This hosted app sends report text to its Streamlit runtime for processing. "
    "Use de-identified text only; do not submit names, dates of birth, or other "
    "identifying health information. Verify every result against the original "
    "report with a qualified clinician."
)

input_mode = st.radio(
    "Report input",
    ("Paste report text", "Upload a .txt file"),
    horizontal=True,
)

report = ""
if input_mode == "Paste report text":
    report = st.text_area(
        "Report text",
        height=240,
        max_chars=60000,
        placeholder="Paste one de-identified English report here.",
    )
else:
    uploaded_file = st.file_uploader("Upload a UTF-8 text file", type=["txt"])
    if uploaded_file is not None:
        try:
            report = uploaded_file.getvalue().decode("utf-8-sig")
        except UnicodeDecodeError:
            st.error("The file must be UTF-8 encoded.")
        else:
            if len(report) > 60000:
                st.error("The report must be no more than 60,000 characters.")
                report = ""
            else:
                st.text_area("Loaded report text", report, height=180, disabled=True)

if st.button("Analyze report", type="primary"):
    if not report.strip():
        st.error("Enter or upload a non-empty report first.")
    else:
        try:
            result = analyze(report)
        except ValueError:
            st.error("The report has no text that can be analyzed.")
        else:
            result.update(extended(report))
            st.session_state["analysis_result"] = result
            st.session_state["analyzed_report"] = report

result = st.session_state.get("analysis_result")
if result is not None:
    if st.session_state.get("analyzed_report") != report:
        st.info("The input changed. Analyze it again to refresh these results.")
    else:
        if result["filtered"]:
            st.info(
                "Some unsupported characters were removed for the original "
                "chest-rule analysis."
            )

        chest_matches = sum(result["labels"].values())
        chest, mentions = st.columns(2)

        with chest:
            st.subheader("Original chest rules")
            st.metric("Matched findings", f"{chest_matches} / {len(result['labels'])}")
            st.dataframe(
                [
                    {
                        "Finding": label,
                        "Result": "Matched" if matched else "No match",
                        "Evidence": " ".join(result["evidence"][label]),
                    }
                    for label, matched in result["labels"].items()
                ],
                hide_index=True,
            )

        with mentions:
            st.subheader("Condition mentions")
            if result["hits"]:
                st.dataframe(
                    [
                        {
                            "Condition": hit["name"],
                            "Context": hit["status"],
                            "Quoted text": hit["quote"],
                        }
                        for hit in result["hits"]
                    ],
                    hide_index=True,
                )
            else:
                st.info("No condition mentions matched.")

        st.subheader("Measurements")
        if result["values"]:
            st.dataframe(
                [
                    {
                        "Measurement": value["label"],
                        "Value": value["value"],
                        "Unit": value["unit"],
                        "Source text": value["source"],
                    }
                    for value in result["values"]
                ],
                hide_index=True,
            )
        else:
            st.info("No supported measurements matched.")

        st.subheader("Cause wording")
        if result["causes"]:
            for cause in result["causes"]:
                st.write(f"> {cause}")
            st.caption("Cause wording is unverified and is not a clinical conclusion.")
        else:
            st.info("No supported cause wording matched.")

        st.caption(
            "Text matching can miss findings or misread context. This tool does not "
            "diagnose disease or recommend treatment."
        )
