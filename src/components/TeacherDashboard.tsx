import React, { useMemo, useState } from 'react';
import { BrandLogo } from './BrandLogo';
import {
  Play,
  Copy,
  Check,
  Wifi,
  Monitor,
  Clock,
  Sliders,
  Sparkles,
  X,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import {
  DifficultyLevel,
  DurationOption,
  RoomSettings,
  RoomSnapshot,
  SpeedLevel,
  StudentPublic,
} from '../../shared/gameTypes';
import { FairyBackdrop } from './FairyBackdrop';
import { FriendBadge } from './GameArtwork';
import { TopAudioBar } from './TopAudioBar';
import { TeacherLeaderboard } from './TeacherLeaderboard';
import { TeacherPodium } from './TeacherPodium';
import { SupabaseSetupModal } from './SupabaseSetupModal';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  snapshot: RoomSnapshot;
  remainingSec: number;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onUpdateSettings: (partial: Partial<RoomSettings>) => void;
  onStartRound: () => void;
  onEndRound: () => void;
  onReplayRound: () => void;
  onCreateNewRoom: () => void;
  onKickStudent: (machineNumber: number) => void;
  onSignOut: () => void;
  onHome: () => void;
}

const DURATION_OPTIONS: DurationOption[] = [60, 90, 120, 180];
const SPEED_OPTIONS: { value: SpeedLevel; label: string }[] = [
  { value: 'slow', label: 'Chậm' },
  { value: 'medium', label: 'Vừa' },
  { value: 'fast', label: 'Nhanh' },
];
const DIFFICULTY_OPTIONS: { value: DifficultyLevel; label: string }[] = [
  { value: 'easy', label: 'Dễ' },
  { value: 'medium', label: 'Vừa' },
  { value: 'hard', label: 'Khó' },
];

export const TeacherDashboard: React.FC<Props> = ({
  snapshot,
  remainingSec,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onUpdateSettings,
  onStartRound,
  onEndRound,
  onReplayRound,
  onCreateNewRoom,
  onKickStudent,
  onSignOut,
  onHome,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const studentByMachine = useMemo(() => {
    const map = new Map<number, StudentPublic>();
    for (const s of snapshot.students) map.set(s.machineNumber, s);
    return map;
  }, [snapshot.students]);

  const handleCopyCode = async () => {
    audioEngine.playButtonClick();
    try {
      await navigator.clipboard.writeText(snapshot.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (snapshot.phase === 'ENDED') {
    return (
      <FairyBackdrop variant="celebration" showParticles>
        <TeacherPodium
          snapshot={snapshot}
          muted={muted}
          volume={volume}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
          onReplay={onReplayRound}
          onNewRoom={onCreateNewRoom}
        />
      </FairyBackdrop>
    );
  }

  if (snapshot.phase === 'COUNTDOWN' || snapshot.phase === 'PLAYING') {
    return (
      <FairyBackdrop variant="meadow" showParticles={false} dimmed>
        <TeacherLeaderboard
          snapshot={snapshot}
          remainingSec={remainingSec}
          muted={muted}
          volume={volume}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
          onEndRound={onEndRound}
        />
      </FairyBackdrop>
    );
  }

  // ---- LOBBY VIEW ----
  return (
    <FairyBackdrop variant="meadow" showParticles={false} dimmed>
      <div className="flex flex-col w-full h-full px-5 py-3.5 md:px-7 md:py-4 gap-3.5">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <h1
              className="game-title-stroke font-black text-2xl md:text-3xl text-[#ffe14d] whitespace-nowrap truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              PHÒNG GIÁO VIÊN
            </h1>
            <button
              type="button"
              onClick={() => {
                audioEngine.playButtonClick();
                setShowShareModal(true);
              }}
              className="btn-3d-white h-10 px-3.5 rounded-xl text-sky-700 font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Wifi className="w-4 h-4 text-emerald-500" />
              <span>Chia sẻ link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playButtonClick();
                onCreateNewRoom();
              }}
              className="btn-3d-white h-10 px-3.5 rounded-xl text-sky-700 font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Mã mới</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playButtonClick();
                onSignOut();
              }}
              className="btn-3d-white h-10 px-3 rounded-xl text-rose-600 font-extrabold text-sm flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Đăng xuất giáo viên"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden xl:inline">Đăng xuất</span>
            </button>
          </div>

          <TopAudioBar
            muted={muted}
            volume={volume}
            onToggleMute={onToggleMute}
            onVolumeChange={onVolumeChange}
            onHome={onHome}
          />
        </div>

        {/* Main Split Layout optimized for 1366x768 & 1920x1080 */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column: Giant Room Code + Settings + Start Button */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 min-h-0">
            {/* Giant Room Code Panel */}
            <div className="card-3d-glass rounded-[2rem] p-5 flex flex-col items-center text-center gap-2 shrink-0">
              <div className="text-sm font-black tracking-wide uppercase text-sky-600">
                Mã phòng thi dành cho học sinh
              </div>
              <div className="flex items-center justify-center gap-2.5">
                {snapshot.code.split('').map((digit, idx) => (
                  <div
                    key={idx}
                    className="w-16 h-20 xl:w-20 xl:h-24 rounded-2xl bg-gradient-to-b from-amber-200 to-amber-300 border-4 border-white shadow-lg flex items-center justify-center font-black text-5xl xl:text-6xl text-sky-950 tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {digit}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 mt-1">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="text-sm font-extrabold text-sky-700 hover:text-sky-900 flex items-center gap-1.5 bg-sky-100 px-3.5 py-1.5 rounded-xl transition-colors"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copiedCode ? 'Đã sao chép mã' : 'Sao chép mã phòng'}
                </button>
              </div>
            </div>

            {/* Settings Card */}
            <div className="card-3d-glass rounded-[2rem] p-5 flex-1 min-h-0 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                {/* Duration */}
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-black text-sky-900 mb-1.5">
                    <Clock className="w-4 h-4 text-orange-500" />
                    <span>Thời gian thi đấu</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {DURATION_OPTIONS.map((sec) => {
                      const active = snapshot.settings.durationSec === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => {
                            audioEngine.playButtonClick();
                            onUpdateSettings({ durationSec: sec });
                          }}
                          className={`py-2 rounded-xl font-black text-sm tabular-nums transition-all ${
                            active
                              ? 'btn-3d-orange text-white'
                              : 'bg-sky-50 text-sky-800 border-2 border-sky-200 hover:bg-sky-100'
                          }`}
                        >
                          {sec} giây
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Object Count */}
                <div>
                  <div className="flex items-center justify-between text-sm font-black text-sky-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-pink-500" />
                      <span>Số lượng đồ vật cùng lúc</span>
                    </span>
                    <span className="text-orange-600 tabular-nums">{snapshot.settings.objectCount} đồ vật</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={20}
                    step={1}
                    value={snapshot.settings.objectCount}
                    onChange={(e) =>
                      onUpdateSettings({ objectCount: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-orange-500 cursor-pointer h-3"
                  />
                  <div className="flex justify-between text-[11px] font-bold text-sky-600 tabular-nums">
                    <span>15</span>
                    <span>40% thiết bị đúng · 60% đồ vật gây nhiễu</span>
                    <span>20</span>
                  </div>
                </div>

                {/* Speed & Difficulty */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-black text-sky-900 mb-1.5">
                      <Sliders className="w-4 h-4 text-sky-500" />
                      <span>Tốc độ</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SPEED_OPTIONS.map((opt) => {
                        const active = snapshot.settings.speed === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              audioEngine.playButtonClick();
                              onUpdateSettings({ speed: opt.value });
                            }}
                            className={`py-2 rounded-xl font-black text-xs transition-all ${
                              active
                                ? 'btn-3d-blue text-white'
                                : 'bg-sky-50 text-sky-800 border-2 border-sky-200 hover:bg-sky-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-black text-sky-900 mb-1.5">
                      <Sliders className="w-4 h-4 text-pink-500" />
                      <span>Độ khó</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIFFICULTY_OPTIONS.map((opt) => {
                        const active = snapshot.settings.difficulty === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              audioEngine.playButtonClick();
                              onUpdateSettings({ difficulty: opt.value });
                            }}
                            className={`py-2 rounded-xl font-black text-xs transition-all ${
                              active
                                ? 'btn-3d-pink text-white'
                                : 'bg-sky-50 text-sky-800 border-2 border-sky-200 hover:bg-sky-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Giant START Button */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playButtonClick();
                  onStartRound();
                }}
                className="btn-3d-green w-full py-4 rounded-2xl text-white font-black text-2xl xl:text-3xl tracking-wide flex items-center justify-center gap-3 shrink-0"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <Play className="w-8 h-8 fill-current" />
                <span>BẮT ĐẦU</span>
              </button>
            </div>
          </div>

          {/* Right Column: Visual 25-Computer Grid */}
          <div className="lg:col-span-7 card-3d-glass rounded-[2rem] p-5 flex flex-col min-h-0">
            <div className="flex items-center justify-between gap-4 mb-3 shrink-0">
              <div>
                <h2
                  className="text-xl xl:text-2xl font-black text-sky-900 leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Danh sách 25 máy tính
                </h2>
                <div className="flex items-center gap-3 text-xs font-extrabold text-sky-700 mt-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-emerald-400 border border-emerald-600 inline-block" />
                    Đã kết nối
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-slate-200 border border-slate-400 inline-block" />
                    Chưa kết nối
                  </span>
                </div>
              </div>

              <div className="bg-emerald-100 border-2 border-emerald-300 px-5 py-2 rounded-2xl text-center shrink-0">
                <div
                  className="text-3xl xl:text-4xl font-black text-emerald-700 leading-none tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {snapshot.connectedCount}/25
                </div>
                <div className="text-[11px] font-extrabold text-emerald-800/80 uppercase leading-tight">
                  học sinh
                </div>
              </div>
            </div>

            {/* 5x5 Computer Tile Grid */}
            <div className="flex-1 min-h-0 grid grid-cols-5 gap-2.5 xl:gap-3">
              {Array.from({ length: 25 }).map((_, idx) => {
                const mNum = idx + 1;
                const student = studentByMachine.get(mNum);
                const isConnected = Boolean(student?.connected);
                const isDisconnectedHold = Boolean(student && !student.connected);

                return (
                  <div
                    key={mNum}
                    className={`relative group rounded-2xl border-[3px] flex flex-col items-center justify-center p-2 transition-all duration-200 ${
                      isConnected
                        ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 border-emerald-600 text-white shadow-md'
                        : isDisconnectedHold
                        ? 'bg-amber-100 border-amber-400 text-amber-800'
                        : 'bg-slate-100/90 border-slate-300 text-slate-400'
                    }`}
                  >
                    {student ? (
                      <>
                        <div className="mb-1">
                          <FriendBadge avatarIndex={student.avatarIndex} animalName={student.name} size={40} />
                        </div>
                        <span
                          className={`text-xs xl:text-sm font-black leading-tight max-w-full truncate px-1 ${
                            isConnected ? 'text-white' : 'text-amber-900'
                          }`}
                          title={student.name}
                        >
                          {student.name}
                        </span>
                      </>
                    ) : (
                      <>
                        <Monitor className="w-7 h-7 xl:w-8 xl:h-8 mb-0.5 opacity-60" />
                        <span className="text-[11px] font-bold leading-tight">Chỗ trống</span>
                      </>
                    )}

                    {student && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playButtonClick();
                          onKickStudent(mNum);
                        }}
                        title={`Xóa ${student.name} khỏi phòng`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute -top-2 -right-2 w-7 h-7 rounded-full bg-rose-500 text-white shadow-md border-2 border-white flex items-center justify-center transition-opacity"
                        aria-label={`Xóa ${student.name} khỏi phòng`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <SupabaseSetupModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        roomCode={snapshot.code}
      />
    </FairyBackdrop>
  );
};
