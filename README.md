## Chạy localhost

```bash
npm install
npm run dev     # http://localhost:5173
npm run build
```
## Deploy lên Streamlit Community Cloud

Streamlit chỉ chạy Python, nên web được build thành **1 file HTML** (`web_build/index.html`) rồi nhúng vào `streamlit_app.py`.

1. Mỗi lần sửa web: `npm run build:streamlit` rồi **commit cả `web_build/index.html`** (Streamlit Cloud không chạy npm).
2. Lần đầu: vào https://share.streamlit.io → *Create app* → chọn repo này, branch `main`, main file `streamlit_app.py` → *Deploy*.
3. Chạy thử trên máy: `pip install -r requirements.txt && streamlit run streamlit_app.py`.

Trong bản Streamlit, router dùng `MemoryRouter` (iframe không có URL thật) nên thanh địa chỉ không đổi khi chuyển trang; dữ liệu vẫn chỉ nằm trong bộ nhớ.
