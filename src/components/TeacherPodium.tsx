import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Medal, RotateCcw, PlusCircle } from 'lucide-react';
import { RoomSnapshot } from '../../shared/gameTypes';
import { ASSET_PATHS } from './FairyBackdrop';
import { TopAudioBar } from './TopAudioBar';
import { BrandLogo } from './BrandLogo';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  snapshot: RoomSnapshot;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onReplay: () => void;
  onNewRoom: () => void;
}

export const TeacherPodium: React.FC<Props> = ({
  snapshot,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onReplay,
  onNewRoom,
}) => {
  // Celebrate with joyful confetti bursts
  useEffect(() => {
    const fire = () => {
      confetti({
        particleCount: 80,
        spread: 80,
        origin: { x: 0.2, y: 0.6 },
        colors: ['#ffd43b', '#4ec5ff', '#ff8cc6', '#5ce679', '#ff922b'],
      });
      confetti({
        particleCount: 80,
        spread: 80,
        origin: { x: 0.8, y: 0.6 },
        colors: ['#ffd43b', '#4ec5ff', '#ff8cc6', '#5ce679', '#ff922b'],
      });
    };
    fire();
    const t1 = window.setTimeout(fire, 1200);
    const t2 = window.setTimeout(fire, 2800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const top1 = snapshot.students.filter((s) => s.rank === 1);
  const top2 = snapshot.students.filter((s) => s.rank === 2);
  const top3 = snapshot.students.filter((s) => s.rank === 3);
  const others = snapshot.students.filter((s) => s.rank > 3);

  const renderPodiumBlock = (
    tier: 1 | 2 | 3,
    group: typeof snapshot.students,
    heightClass: string
  ) => {
    const config =
      tier === 1
        ? {
            bg: 'from-yellow-300 via-amber-400 to-amber-500',
            border: 'border-amber-200',
            text: 'text-amber-950',
            label: 'HẠNG NHẤT',
            icon: <Trophy className="w-12 h-12 text-amber-600 drop-shadow-md" />,
            badgeBg: 'bg-amber-100 border-amber-400',
          }
        : tier === 2
        ? {
            bg: 'from-slate-200 via-slate-300 to-slate-400',
            border: 'border-white',
            text: 'text-slate-900',
            label: 'HẠNG NHÌ',
            icon: <Medal className="w-10 h-10 text-slate-600 drop-shadow-md" />,
            badgeBg: 'bg-slate-100 border-slate-400',
          }
        : {
            bg: 'from-orange-200 via-orange-300 to-orange-400',
            border: 'border-orange-100',
            text: 'text-orange-950',
            label: 'HẠNG BA',
            icon: <Medal className="w-10 h-10 text-orange-700 drop-shadow-md" />,
            badgeBg: 'bg-orange-100 border-orange-400',
          };

    return (
      <div className="flex-1 flex flex-col items-center justify-end max-w-xs">
        {/* Winners floating card */}
        {group.length > 0 ? (
          <div className="flex flex-col items-center gap-2 mb-3 animate-float-gentle">
            <div className={`w-16 h-16 rounded-full border-4 flex items-center justify-center shadow-lg ${config.badgeBg}`}>
              {config.icon}
            </div>
            <div className="bg-white/95 rounded-3xl px-5 py-3 shadow-xl border-4 border-white text-center min-w-[160px]">
              <div className="flex flex-col items-center gap-1 mb-1">
                {group.map((s) => (
                  <div
                    key={s.machineNumber}
                    className="font-black text-2xl xl:text-3xl text-sky-950 max-w-[220px] truncate leading-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                    title={s.name}
                  >
                    {s.name}
                  </div>
                ))}
              </div>
              <div
                className="font-black text-2xl xl:text-3xl text-orange-600 leading-none tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {group[0].score} điểm
              </div>
              <div className="text-xs font-extrabold text-sky-700 mt-1 tabular-nums">
                {group[0].correctCount} thiết bị đúng
                {group.length > 1 ? ' · Đồng hạng' : ''}
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-4 text-sm font-bold text-sky-900/60 bg-white/60 px-4 py-2 rounded-2xl">
            Chưa có học sinh
          </div>
        )}

        {/* Podium pillar */}
        <div
          className={`w-full ${heightClass} rounded-t-[2rem] bg-gradient-to-b ${config.bg} border-4 border-b-0 ${config.border} shadow-2xl flex flex-col items-center justify-start pt-4`}
        >
          <span
            className={`font-black text-5xl xl:text-6xl leading-none drop-shadow-sm ${config.text}`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {tier}
          </span>
          <span className={`font-black text-xs xl:text-sm tracking-wider mt-1 ${config.text}`}>
            {config.label}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full h-full px-6 py-4 gap-3">
      {/* Top controls */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" className="mr-1" />
          <button
            type="button"
            onClick={() => {
              audioEngine.playButtonClick();
              onReplay();
            }}
            className="btn-3d-green h-12 px-6 rounded-2xl text-white font-black text-base flex items-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-5 h-5" />
            <span>CHƠI LẠI</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playButtonClick();
              onNewRoom();
            }}
            className="btn-3d-white h-12 px-5 rounded-2xl text-sky-800 font-black text-base flex items-center gap-2 whitespace-nowrap"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Phòng mới</span>
          </button>
        </div>

        <TopAudioBar
          muted={muted}
          volume={volume}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
        />
      </div>

      {/* Headline */}
      <div className="text-center shrink-0">
        <h1
          className="game-title-stroke font-black leading-tight text-[#ffe14d]"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.85rem, 3.6vw, 3.35rem)',
          }}
        >
          CHÚC MỪNG CÁC SIÊU NHÍ CÔNG NGHỆ!
        </h1>
      </div>

      {/* TOP 3 Podium + Cheering Mascot */}
      <div className="flex-1 min-h-0 flex items-end justify-center gap-4 md:gap-8 pb-1">
        <div className="hidden xl:flex flex-col items-center mb-6 shrink-0">
          <div className="w-40 h-40 rounded-[2rem] overflow-hidden border-[5px] border-white shadow-2xl bg-sky-100 animate-mascot-cheer">
            <img
              src={ASSET_PATHS.robotCheer}
              alt="Robot cổ vũ chiến thắng"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="flex items-end justify-center gap-3 md:gap-5 w-full max-w-4xl h-full pt-4">
          {renderPodiumBlock(2, top2, 'h-28 md:h-36')}
          {renderPodiumBlock(1, top1, 'h-40 md:h-48')}
          {renderPodiumBlock(3, top3, 'h-20 md:h-28')}
        </div>

        <div className="hidden xl:flex flex-col items-center mb-6 shrink-0">
          <div className="w-40 h-40 rounded-[2rem] overflow-hidden border-[5px] border-white shadow-2xl bg-sky-100 animate-mascot-cheer" style={{ animationDelay: '0.25s' }}>
            <img
              src={ASSET_PATHS.robotCheer}
              alt="Robot chúc mừng"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Remaining participants horizontal strip */}
      {others.length > 0 && (
        <div className="card-3d-glass rounded-3xl px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {others.map((s) => (
              <div
                key={s.machineNumber}
                className="shrink-0 bg-sky-50 border-2 border-sky-200 rounded-2xl px-3.5 py-1.5 flex items-center gap-2 tabular-nums"
              >
                <span className="font-black text-sky-600 text-sm">#{s.rank}</span>
                <span className="font-black text-sky-950 text-sm max-w-[160px] truncate">
                  {s.name}
                </span>
                <span className="font-extrabold text-orange-600 text-sm">{s.score}đ</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
