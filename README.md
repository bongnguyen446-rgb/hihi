# BÉ TINH MẮT – NHANH TAY (Supabase + Vercel)

Ứng dụng web trò chơi giáo dục nhiều người chơi dành cho học sinh mầm non **4–6 tuổi**, triển khai dạng **Vite + React + TypeScript** trên **Vercel** với backend **Supabase (PostgreSQL + Realtime + Authentication)**.

Không sử dụng Node.js server riêng, không Socket.IO, không Firebase.

---

## 1. Cấu trúc bảo mật & Tối ưu Supabase Free Plan

- **Các bảng PostgreSQL** (`supabase/schema.sql`):
  - `teacher_profiles`: danh sách tài khoản giáo viên được cấp quyền tạo & điều khiển phòng thi.
  - `rooms`: mã phòng thi, trạng thái (`LOBBY`, `COUNTDOWN`, `PLAYING`, `ENDED`), thời gian bắt đầu/kết thúc theo giờ máy chủ.
  - `game_rounds`: lượt thi đấu, `seed` sinh đồ vật công bằng chung cho 25 máy, cấu hình độ khó.
  - `game_round_answers`: bảng nội bộ lưu đáp án `target_item_ids` / `distractor_item_ids` (RLS khóa hoàn toàn, client không thể đọc trực tiếp qua REST API).
  - `players`: tên học sinh, vị trí slot nội bộ `1–25` tự động gán (`UNIQUE`), điểm số, số bấm đúng/sai, trạng thái kết nối.
  - `game_events`: lịch sử nháy chuột kèm `UNIQUE INDEX (round_id, player_id, item_id)` chống cộng điểm lặp tuyệt đối.
- **Bảo mật RLS + RPC nguyên tử**:
  - Bật **Row Level Security** trên tất cả bảng và thu hồi toàn bộ quyền `INSERT / UPDATE / DELETE` trực tiếp từ trình duyệt.
  - Học sinh dùng **Supabase Anonymous Auth** (không cần tạo tài khoản/mật khẩu; tải lại trang vẫn giữ nguyên phiên & điểm số).
  - Giáo viên đăng nhập bằng **Email / Mật khẩu** và phải có mặt trong `teacher_profiles`.
  - Điểm số được xác thực và cộng nguyên tử bằng hàm RPC `submit_click_event`.
- **Tối ưu Realtime Free Plan**:
  - Chuyển động đồ vật chạy hoàn toàn ở trình duyệt từ `seed` chung; **không lưu tọa độ** và **không ghi đồng hồ đếm ngược mỗi giây** vào database.
  - Chỉ bật Realtime cho `rooms` và `players`.
  - Giáo viên nhận cập nhật bảng điểm trực tiếp của 25 máy. Học sinh chỉ nghe `players` khi ở phòng chờ; khi vào thi đấu sẽ tự hủy đăng ký `players` và chỉ nghe duy nhất 1 dòng `rooms` để tiết kiệm tối đa băng thông Realtime.

---

## 2. Hướng dẫn thiết lập Supabase (làm 1 lần)

1. Tạo dự án miễn phí tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor → New Query**, dán toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql) và bấm **Run**.
3. **Bật Anonymous Auth cho học sinh**:
   - Vào **Authentication → Sign In / Providers → Anonymous Sign-Ins** → bật **Enable Anonymous Sign-Ins** → **Save**.
4. **Kiểm tra Realtime**:
   - Script `supabase/schema.sql` đã tự thêm `rooms` và `players` vào `supabase_realtime`.
   - Bạn có thể kiểm tra lại tại **Database → Publications → supabase_realtime** đảm bảo `rooms` và `players` đang bật.
5. **Tạo tài khoản giáo viên**:
   - Vào **Authentication → Users → Add User → Create new user** (nhập email + mật khẩu giáo viên).
   - Mở **SQL Editor** và chạy lệnh sau (thay đúng email của bạn):
     ```sql
     insert into public.teacher_profiles (user_id, email, display_name, role)
     select id, email, 'Giáo viên Tin học', 'teacher'
     from auth.users
     where email = 'giaovien@truong.edu.vn'
     on conflict (user_id) do nothing;
     ```
6. **Lấy khóa kết nối**:
   - Vào **Project Settings → API** và sao chép:
     - **Project URL** → `VITE_SUPABASE_URL`
     - **Publishable key** (hoặc `anon public` key) → `VITE_SUPABASE_PUBLISHABLE_KEY`
   - *Lưu ý: Tuyệt đối KHÔNG đưa `service_role` key vào frontend hoặc Vercel.*

---

## 3. Chạy thử trên máy tính

```bash
cp .env.example .env
# Điền VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY vào .env
npm install
npm run dev
```

---

## 4. Triển khai lên Vercel từ GitHub

1. Đẩy toàn bộ mã nguồn dự án lên **GitHub** (đảm bảo `.env` nằm trong `.gitignore`).
2. Đăng nhập [vercel.com](https://vercel.com) → **Add New → Project** → chọn repository GitHub vừa tạo.
3. Cấu hình build (Vercel tự nhận diện Vite):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Trong mục **Environment Variables**, thêm đúng 2 biến:
   - `VITE_SUPABASE_URL` = Project URL của Supabase
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = Publishable / Anon public key của Supabase
5. Bấm **Deploy**. File `vercel.json` đã cấu hình sẵn SPA rewrite và header bảo mật.
6. Khi có đường link Vercel (ví dụ `https://be-tinh-mat.vercel.app`), **giáo viên** đăng nhập tạo phòng thi và bấm **Chia sẻ link** để gửi đường dẫn `https://.../?room=XXXX` cho tất cả 25 máy học sinh!
