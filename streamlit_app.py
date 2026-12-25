"""Hiển thị web demo xipat 5S trên Streamlit.

Web là app React tĩnh, được build thành 1 file HTML bằng `npm run build:streamlit`
(→ web_build/index.html, file này phải được commit). Streamlit chỉ nhúng file đó vào iframe.
"""

from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="xipat 5S", page_icon="✅", layout="wide")

# Ẩn khung của Streamlit, để web chiếm toàn màn hình
st.markdown(
    """
    <style>
      header[data-testid="stHeader"], footer, #MainMenu { display: none !important; }
      .block-container, [data-testid="stMainBlockContainer"] { padding: 0 !important; max-width: 100% !important; }
      iframe { display: block; height: 100vh !important; height: 100dvh !important; }
    </style>
    """,
    unsafe_allow_html=True,
)

html = (Path(__file__).parent / "web_build" / "index.html").read_text(encoding="utf-8")
components.html(html, height=900, scrolling=True)
