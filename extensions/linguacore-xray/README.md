# LinguaCore X-Ray — Chrome / Edge Extension (Manifest V3)

Tiện ích trình duyệt độc lập giúp bạn **tra từ tức thì bằng Shadow DOM trên mọi trang web**, **học trực tiếp trên phụ đề YouTube** (tự tô nổi từ chưa thuộc + phím tắt `R` tua lùi 4 giây shadowing) và **lưu từ về bộ thẻ `X-Ray Web Vocab`** trên tài khoản LinguaCore của bạn (0 API Key AI, tuân thủ 100% Row Level Security của Supabase).

---

## 1. Hướng dẫn cài đặt (Chrome & Microsoft Edge)

1. Mở trình duyệt và truy cập:
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`
2. Bật công tắc **Developer mode** (*Chế độ dành cho nhà phát triển*) ở góc trên bên phải.
3. Bấm **Load unpacked** (*Tải tiện ích đã giải nén*).
4. Chọn thư mục **`extensions/linguacore-xray`** trong dự án `english-edtech-platform`.
5. Ghim biểu tượng **⚡ LinguaCore X-Ray** lên thanh công cụ trình duyệt.

---

## 2. Cấu hình kết nối Supabase an toàn (RLS)

> **Lưu ý bảo mật:** Tiện ích **tuyệt đối không** sử dụng `SUPABASE_SERVICE_ROLE_KEY`.

1. Bấm vào biểu tượng **LinguaCore X-Ray** trên thanh công cụ trình duyệt.
2. Điền 2 thông số công khai từ `.env.local` của bạn:
   - **Supabase Project URL:** giá trị `NEXT_PUBLIC_SUPABASE_URL`
   - **Supabase Anon Key:** giá trị `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Chọn **Đăng nhập bằng Email / Mật khẩu** (hoặc dán JWT phiên cá nhân) → bấm **Đăng nhập & Lưu cấu hình**.
4. Nếu bạn chưa đăng nhập hoặc bị mất mạng khi tra từ, mọi từ bấm lưu sẽ tự động xếp vào hàng đợi cục bộ (`chrome.storage.local`) để bấm **Đồng bộ ngay** bất cứ lúc nào.

---

## 3. Tính năng chính

- **Tra từ mọi trang web (`content.js` + Shadow DOM):** Nhấn đúp (`dblclick`) hoặc bôi đen bất kỳ từ tiếng Anh nào (có tùy chọn **Giữ phím `Alt`** trong popup để tránh vướng khi đọc báo). Thẻ Dark Aurora nổi lên không bị vỡ CSS trang gốc, tích hợp phát âm `en-US` / `en-GB`, tra `Free Dictionary API` và lưu 1 chạm vào bộ **`X-Ray Web Vocab`**.
- **Chế độ học trên YouTube (`youtube.js`):**
  - Bật phụ đề tiếng Anh (CC) trên YouTube: các từ bạn **chưa thuộc** sẽ được gạch chân hổ phách nhẹ nhàng.
  - Bấm trực tiếp vào từ trên phụ đề để **tạm dừng video** và mở thẻ X-Ray ngay tại chỗ.
  - Nhấn phím **`R`** (tự bỏ qua khi bạn đang gõ bình luận hoặc tìm kiếm) để **tua lùi nhanh 4 giây** và phát lại câu vừa nghe cho việc shadowing.
