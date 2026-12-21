import React, { useState } from 'react';
import { X, Database, Copy, Check, Globe } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  roomCode?: string;
}

export const SupabaseSetupModal: React.FC<Props> = ({ open, onClose, roomCode }) => {
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!open) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const directUrl = roomCode ? `${origin}/?room=${roomCode}` : origin;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/50 backdrop-blur-sm p-4">
      <div className="card-3d-glass w-full max-w-2xl rounded-[2rem] p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="btn-3d-white w-10 h-10 rounded-xl flex items-center justify-center text-sky-800 absolute top-5 right-5"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-sky-900" style={{ fontFamily: 'var(--font-display)' }}>
              {roomCode ? 'Đường dẫn cho 25 máy học sinh' : 'Cấu hình Supabase & Vercel'}
            </h2>
            <p className="text-sm font-bold text-sky-700/80">
              Hoạt động trực tuyến qua một đường link Vercel dùng chung
            </p>
          </div>
        </div>

        <div className="space-y-4 text-sky-900">
          {roomCode && (
            <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-sky-600 mb-1.5">
                Gửi đường dẫn này cho 25 máy học sinh
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white px-3.5 py-2.5 rounded-xl border border-sky-200 text-sky-900 font-bold text-sm truncate">
                  {directUrl}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(directUrl).catch(() => {});
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 1800);
                  }}
                  className="btn-3d-blue h-11 px-4 rounded-xl text-white font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedUrl ? 'Đã chép' : 'Sao chép'}
                </button>
              </div>
            </div>
          )}

          <div className="bg-white/95 rounded-2xl p-4 border-2 border-emerald-200 space-y-2">
            <div className="flex items-center gap-2 font-black text-emerald-700">
              <Database className="w-4 h-4" />
              <span>Các bước bật Supabase (chỉ làm 1 lần)</span>
            </div>
            <ol className="text-sm font-bold text-slate-700 space-y-1.5 list-decimal list-inside">
              <li>Tạo dự án miễn phí tại <strong>supabase.com</strong>.</li>
              <li>Mở <strong>SQL Editor</strong>, dán toàn bộ file <code className="bg-slate-100 px-1.5 py-0.5 rounded">supabase/schema.sql</code> rồi bấm <strong>Run</strong>.</li>
              <li>Vào <strong>Authentication → Providers → Anonymous Sign-Ins</strong> và bật lên để học sinh vào không cần tài khoản.</li>
              <li>Tạo tài khoản email/mật khẩu giáo viên tại <strong>Authentication → Users</strong> và cấp quyền trong bảng <code className="bg-slate-100 px-1.5 py-0.5 rounded">teacher_profiles</code> bằng SQL sau:</li>
              <li>Khai báo 2 biến môi trường trên Vercel: <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> và <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_PUBLISHABLE_KEY</code>.</li>
            </ol>
            <div className="bg-slate-900 text-emerald-300 rounded-xl p-3 text-xs font-mono overflow-x-auto">
              <pre>{`insert into public.teacher_profiles (user_id, email, display_name, role)
select id, email, 'Giáo viên Tin học', 'teacher'
from auth.users
where email = 'giaovien@truong.edu.vn'
on conflict (user_id) do nothing;`}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
