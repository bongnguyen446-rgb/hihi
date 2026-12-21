import React, { useState } from 'react';
import { Lock, Mail, LogIn, ShieldCheck, Copy, Check, Eye, EyeOff } from 'lucide-react';
import { FairyBackdrop, ASSET_PATHS } from './FairyBackdrop';
import { TopAudioBar } from './TopAudioBar';
import { BrandLogo } from './BrandLogo';
import { signInTeacher, signOutUser } from '../lib/gameService';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  unauthorizedEmail: string | null;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onSuccess: () => void;
  onHome: () => void;
}

export const TeacherAuthModal: React.FC<Props> = ({
  unauthorizedEmail,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onSuccess,
  onHome,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const authSql = unauthorizedEmail
    ? `insert into public.teacher_profiles (user_id, email, display_name, role)\nselect id, email, 'Giáo viên Tin học', 'teacher'\nfrom auth.users\nwhere lower(email) = lower('${unauthorizedEmail.replace(/'/g, "''")}')\non conflict (user_id) do nothing;`
    : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    audioEngine.unlock();
    audioEngine.playButtonClick();
    setError(null);
    setLoading(true);
    try {
      const res = await signInTeacher(email, password);
      if (!res.authorized) {
        setError('Tài khoản đã đăng nhập nhưng chưa được cấp quyền giáo viên trong teacher_profiles.');
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng nhập.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <FairyBackdrop variant="meadow" showParticles dimmed>
      <div className="flex flex-col w-full h-full px-6 py-4">
        <div className="flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <h1
              className="game-title-stroke font-black text-2xl md:text-3xl text-[#ffe14d] whitespace-nowrap truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ĐĂNG NHẬP GIÁO VIÊN
            </h1>
          </div>
          <TopAudioBar
            muted={muted}
            volume={volume}
            onToggleMute={onToggleMute}
            onVolumeChange={onVolumeChange}
            onHome={onHome}
          />
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center p-2">
          <div className="card-3d-glass rounded-[2.2rem] p-6 md:p-8 w-full max-w-md flex flex-col items-center gap-4">
            <div className="w-24 h-24 rounded-[1.8rem] overflow-hidden border-4 border-amber-200 shadow-lg bg-amber-50">
              <img
                src={ASSET_PATHS.teacherAvatar}
                alt="Giáo viên"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            {unauthorizedEmail ? (
              <div className="w-full space-y-3 text-center">
                <div className="inline-flex items-center gap-1.5 text-amber-700 font-black text-lg">
                  <ShieldCheck className="w-6 h-6" />
                  <span>Cần cấp quyền giáo viên</span>
                </div>
                <p className="text-sm font-bold text-slate-700">
                  Tài khoản <strong>{unauthorizedEmail}</strong> chưa có trong bảng{' '}
                  <code className="bg-sky-100 px-1.5 py-0.5 rounded">teacher_profiles</code>. Chạy đoạn SQL sau trong Supabase SQL Editor:
                </p>
                <div className="relative text-left bg-slate-900 text-emerald-300 rounded-2xl p-3 text-xs font-mono overflow-x-auto">
                  <pre>{authSql}</pre>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(authSql).catch(() => {});
                      setCopiedSql(true);
                      setTimeout(() => setCopiedSql(false), 1800);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-lg font-sans font-bold text-xs"
                  >
                    {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSql ? 'Đã sao chép SQL' : 'Sao chép SQL'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onSuccess()}
                    className="btn-3d-green flex-1 py-3 rounded-2xl text-white font-black text-base"
                  >
                    Kiểm tra lại
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutUser();
                      onSuccess();
                    }}
                    className="btn-3d-white px-4 py-3 rounded-2xl text-sky-800 font-extrabold text-sm"
                  >
                    Đổi tài khoản
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="w-full space-y-3.5">
                <p className="text-center text-sm font-bold text-sky-800">
                  Dùng tài khoản giáo viên đã được cấp quyền trên Supabase để tạo phòng và điều khiển cuộc thi.
                </p>

                <div>
                  <label className="text-xs font-black uppercase text-sky-700 mb-1 block">Email giáo viên</label>
                  <div className="relative">
                    <Mail className="w-5 h-5 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="giaovien@truong.edu.vn"
                      className="w-full h-12 rounded-2xl bg-sky-50 border-2 border-sky-200 pl-11 pr-4 font-bold text-sky-950 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-sky-700 mb-1 block">Mật khẩu</label>
                  <div className="relative">
                    <Lock className="w-5 h-5 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-12 rounded-2xl bg-sky-50 border-2 border-sky-200 pl-11 pr-12 font-bold text-sky-950 focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-sky-600 hover:text-sky-900 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="bg-rose-50 border-2 border-rose-300 text-rose-700 font-bold text-xs rounded-2xl px-3.5 py-2.5 text-center leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-3d-blue w-full py-3.5 rounded-2xl text-white font-black text-xl flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <LogIn className="w-5 h-5" />
                  <span>{loading ? 'ĐANG ĐĂNG NHẬP...' : 'ĐĂNG NHẬP'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </FairyBackdrop>
  );
};
