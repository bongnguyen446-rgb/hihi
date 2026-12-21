import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Trophy, Medal, Star, Square, WifiOff, ArrowUp } from 'lucide-react';
import {
  RoomSnapshot,
  StudentPublic,
  formatClock,
} from '../../shared/gameTypes';
import { TopAudioBar } from './TopAudioBar';
import { BrandLogo } from './BrandLogo';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  snapshot: RoomSnapshot;
  remainingSec: number;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onEndRound: () => void;
}

interface SurgeInfo {
  movedUp: boolean;
  gainedScore: boolean;
  deltaRank: number;
  timestamp: number;
}

const TOP_BAR_GRADIENTS = [
  'linear-gradient(90deg, #f59e0b, #fde047)', // #1 Gold
  'linear-gradient(90deg, #64748b, #cbd5e1)', // #2 Silver
  'linear-gradient(90deg, #ea580c, #fdba74)', // #3 Bronze
  'linear-gradient(90deg, #0284c7, #38bdf8)', // #4 Bright Sky
  'linear-gradient(90deg, #16a34a, #4ade80)', // #5 Bright Emerald
];

const REST_BAR_GRADIENTS = [
  'linear-gradient(90deg, #38bdf8, #7dd3fc)',
  'linear-gradient(90deg, #f472b6, #f9a8d4)',
  'linear-gradient(90deg, #a78bfa, #c4b5fd)',
  'linear-gradient(90deg, #fb923c, #fdba74)',
  'linear-gradient(90deg, #34d399, #6ee7b7)',
];

/**
 * Gameshow live leaderboard with true FLIP jumping/floating animation:
 * - Students with higher score literally fly & pop upward when overtaking!
 * - TOP 5 are prominently displayed in bold, larger glowing cards on top.
 * - All 25 machines fit smoothly on 1366x768 and 1920x1080 projectors.
 */
export const TeacherLeaderboard: React.FC<Props> = ({
  snapshot,
  remainingSec,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onEndRound,
}) => {
  const isUrgent = snapshot.phase === 'PLAYING' && remainingSec <= 10;
  const totalSec = snapshot.settings.durationSec;
  const progressPct =
    snapshot.phase === 'COUNTDOWN'
      ? 100
      : Math.max(0, Math.min(100, (remainingSec / totalSec) * 100));

  // Merge ranked joined students with unjoined slots so all 25 PCs stay visible
  const allRows = useMemo(() => {
    const joinedByMachine = new Map<number, StudentPublic>();
    for (const s of snapshot.students) joinedByMachine.set(s.machineNumber, s);

    const rows: Array<{
      machineNumber: number;
      name: string;
      joined: boolean;
      connected: boolean;
      score: number;
      correctCount: number;
      wrongCount: number;
      rank: number | null;
      slotOrder: number;
    }> = snapshot.students.map((s, idx) => ({
      machineNumber: s.machineNumber,
      name: s.name,
      joined: true,
      connected: s.connected,
      score: s.score,
      correctCount: s.correctCount,
      wrongCount: s.wrongCount,
      rank: s.rank,
      slotOrder: idx,
    }));

    for (let m = 1; m <= 25; m++) {
      if (!joinedByMachine.has(m)) {
        rows.push({
          machineNumber: m,
          name: 'Chờ học sinh',
          joined: false,
          connected: false,
          score: 0,
          correctCount: 0,
          wrongCount: 0,
          rank: null,
          slotOrder: rows.length,
        });
      }
    }
    return rows;
  }, [snapshot.students]);

  const top5Rows = allRows.slice(0, 5);
  const restRows = allRows.slice(5, 25);

  const maxScore = useMemo(
    () => Math.max(40, ...snapshot.students.map((s) => s.score)),
    [snapshot.students]
  );

  // Refs for true FLIP movement animation whenever positions change
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<number, DOMRect>>(new Map());
  const prevStateRef = useRef<Map<number, { order: number; score: number }>>(new Map());
  const [surgingMap, setSurgingMap] = useState<Map<number, SurgeInfo>>(() => new Map());
  const clearTimerRef = useRef<number | null>(null);

  const setCardRef = (machineNumber: number) => (el: HTMLDivElement | null) => {
    if (el) {
      cardRefs.current.set(machineNumber, el);
    } else {
      cardRefs.current.delete(machineNumber);
    }
  };

  useLayoutEffect(() => {
    const newRects = new Map<number, DOMRect>();
    const newSurge = new Map<number, SurgeInfo>();
    const now = Date.now();
    let hasAnySurge = false;

    for (const row of allRows) {
      const el = cardRefs.current.get(row.machineNumber);
      if (!el) continue;

      const nextRect = el.getBoundingClientRect();
      newRects.set(row.machineNumber, nextRect);

      const prevRect = prevRectsRef.current.get(row.machineNumber);
      const prevInfo = prevStateRef.current.get(row.machineNumber);

      if (prevRect && prevInfo && row.joined) {
        const dx = prevRect.left - nextRect.left;
        const dy = prevRect.top - nextRect.top;
        const movedUp = row.slotOrder < prevInfo.order;
        const gainedScore = row.score > prevInfo.score;
        const deltaRank = prevInfo.order - row.slotOrder;

        if (movedUp || gainedScore) {
          hasAnySurge = true;
          if (movedUp) {
            audioEngine.playRankUp();
          }
          newSurge.set(row.machineNumber, {
            movedUp,
            gainedScore,
            deltaRank: Math.max(0, deltaRank),
            timestamp: now,
          });
        }

        // Apply FLIP transform if position actually changed
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          const jumpScale = movedUp ? 1.12 : 0.96;
          el.style.transition = 'none';
          el.style.zIndex = movedUp ? '40' : '15';
          el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${jumpScale})`;

          // Force layout reflow so browser commits starting offset before transitioning
          void el.offsetWidth;

          el.style.transition = movedUp
            ? 'transform 620ms cubic-bezier(0.22, 1.28, 0.36, 1)'
            : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)';
          el.style.transform = 'translate3d(0, 0, 0) scale(1)';

          window.setTimeout(() => {
            if (el) {
              el.style.zIndex = '';
            }
          }, 680);
        } else if (gainedScore) {
          // Score jumped even if staying in same spot — gentle cheerful pop upward!
          el.style.transition = 'none';
          el.style.transform = 'translate3d(0, -10px, 0) scale(1.06)';
          void el.offsetWidth;
          el.style.transition = 'transform 420ms cubic-bezier(0.22, 1.35, 0.36, 1)';
          el.style.transform = 'translate3d(0, 0, 0) scale(1)';
        }
      }

      prevStateRef.current.set(row.machineNumber, {
        order: row.slotOrder,
        score: row.score,
      });
    }

    prevRectsRef.current = newRects;

    if (hasAnySurge) {
      setSurgingMap((prev) => {
        const merged = new Map(prev);
        for (const [k, v] of newSurge.entries()) merged.set(k, v);
        return merged;
      });
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = window.setTimeout(() => {
        setSurgingMap(new Map());
      }, 1250);
    }
  }, [allRows]);

  React.useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const renderTop5Card = (row: (typeof allRows)[number], index: number) => {
    const position = index + 1;
    const isActiveScore = row.joined && row.score > 0;
    const displayRank = row.joined && row.rank ? row.rank : position;
    const surge = surgingMap.get(row.machineNumber);
    const pct = row.joined ? Math.min(100, Math.round((row.score / maxScore) * 100)) : 0;

    // Distinct bold styling for each TOP 5 rank!
    const theme =
      position === 1 && isActiveScore
        ? {
            bg: 'from-amber-200 via-yellow-100 to-amber-50',
            border: 'border-amber-500',
            ring: 'shadow-[0_10px_0_rgba(217,119,6,0.32),0_16px_28px_rgba(217,119,6,0.28)]',
            badge: 'bg-gradient-to-b from-yellow-300 to-amber-500 text-amber-950 border-white',
            scoreColor: 'text-amber-700',
            icon: <Trophy className="w-6 h-6 xl:w-7 xl:h-7" />,
            bar: TOP_BAR_GRADIENTS[0],
          }
        : position === 2 && isActiveScore
        ? {
            bg: 'from-slate-200 via-white to-slate-100',
            border: 'border-slate-500',
            ring: 'shadow-[0_9px_0_rgba(71,85,105,0.28),0_14px_24px_rgba(71,85,105,0.2)]',
            badge: 'bg-gradient-to-b from-slate-200 to-slate-500 text-white border-white',
            scoreColor: 'text-slate-800',
            icon: <Medal className="w-6 h-6 xl:w-7 xl:h-7" />,
            bar: TOP_BAR_GRADIENTS[1],
          }
        : position === 3 && isActiveScore
        ? {
            bg: 'from-orange-200 via-orange-50 to-amber-50',
            border: 'border-orange-500',
            ring: 'shadow-[0_9px_0_rgba(194,65,12,0.28),0_14px_24px_rgba(194,65,12,0.2)]',
            badge: 'bg-gradient-to-b from-orange-300 to-orange-600 text-white border-white',
            scoreColor: 'text-orange-700',
            icon: <Medal className="w-6 h-6 xl:w-7 xl:h-7" />,
            bar: TOP_BAR_GRADIENTS[2],
          }
        : position === 4 && row.joined
        ? {
            bg: 'from-sky-200 via-sky-50 to-white',
            border: 'border-sky-500',
            ring: 'shadow-[0_8px_0_rgba(2,132,199,0.25),0_12px_20px_rgba(2,132,199,0.18)]',
            badge: 'bg-gradient-to-b from-sky-400 to-sky-600 text-white border-white',
            scoreColor: 'text-sky-800',
            icon: <Star className="w-5 h-5 xl:w-6 xl:h-6 fill-current" />,
            bar: TOP_BAR_GRADIENTS[3],
          }
        : row.joined
        ? {
            bg: 'from-emerald-200 via-emerald-50 to-white',
            border: 'border-emerald-500',
            ring: 'shadow-[0_8px_0_rgba(22,163,74,0.25),0_12px_20px_rgba(22,163,74,0.18)]',
            badge: 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white border-white',
            scoreColor: 'text-emerald-800',
            icon: <Star className="w-5 h-5 xl:w-6 xl:h-6 fill-current" />,
            bar: TOP_BAR_GRADIENTS[4],
          }
        : {
            bg: 'from-white/75 to-slate-100/70',
            border: 'border-slate-300',
            ring: 'shadow-sm',
            badge: 'bg-slate-200 text-slate-500 border-white',
            scoreColor: 'text-slate-400',
            icon: null,
            bar: REST_BAR_GRADIENTS[0],
          };

    return (
      <div
        key={row.machineNumber}
        ref={setCardRef(row.machineNumber)}
        className={`relative rounded-[1.6rem] bg-gradient-to-b ${theme.bg} border-[4px] ${theme.border} ${theme.ring} px-3.5 py-2.5 xl:px-4 xl:py-3 flex flex-col justify-between min-w-0 will-change-transform ${
          surge ? 'animate-rank-surge' : ''
        } ${position === 1 && isActiveScore ? '-translate-y-1' : ''}`}
      >
        {/* Overtake / Score Pop Badge */}
        {surge && (surge.movedUp || surge.gainedScore) && (
          <div className="absolute -top-4 left-1/2 pointer-events-none z-50 animate-badge-rise whitespace-nowrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 text-white font-black text-xs border-2 border-white shadow-lg">
              <ArrowUp className="w-3.5 h-3.5 stroke-[3]" />
              {surge.movedUp ? 'LÊN HẠNG!' : '+10!'}
            </span>
          </div>
        )}

        {/* Top row: Big Bold Rank Badge + Machine Number */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-11 h-11 xl:w-12 xl:h-12 rounded-2xl border-[3px] shadow-md flex items-center justify-center font-black shrink-0 tabular-nums text-xl ${theme.badge}`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {theme.icon || displayRank}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] xl:text-[11px] font-black uppercase tracking-wide text-sky-700/90 tabular-nums">
                HẠNG #{displayRank}
              </div>
              <div
                className="font-black text-xl xl:text-2xl text-sky-950 truncate flex items-center gap-1"
                style={{ fontFamily: 'var(--font-display)' }}
                title={row.name}
              >
                <span className="truncate">{row.name}</span>
                {row.joined && !row.connected && (
                  <WifiOff className="w-4 h-4 text-rose-500 shrink-0" />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Center Big Bold Score */}
        <div className="flex items-baseline justify-between gap-2 my-1">
          <div className="flex items-baseline gap-1 min-w-0">
            <span
              className={`font-black text-4xl xl:text-5xl leading-none tabular-nums tracking-tight ${theme.scoreColor}`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {row.joined ? row.score : '—'}
            </span>
            <span className="font-black text-xs xl:text-sm text-sky-700">điểm</span>
          </div>
          {row.joined && (
            <span className="text-xs xl:text-sm font-black text-sky-800 whitespace-nowrap tabular-nums">
              {row.correctCount} đúng
            </span>
          )}
        </div>

        {/* Thick Vibrant Progress Bar */}
        <div className="h-4 xl:h-5 w-full rounded-full bg-white/85 p-0.5 shadow-inner border border-sky-200 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${row.joined && row.score > 0 ? Math.max(10, pct) : 0}%`,
              background: theme.bar,
            }}
          />
        </div>
      </div>
    );
  };

  const renderCompactRow = (row: (typeof allRows)[number], globalIndex: number) => {
    const surge = surgingMap.get(row.machineNumber);
    const pct = row.joined ? Math.min(100, Math.round((row.score / maxScore) * 100)) : 0;
    const barGrad = REST_BAR_GRADIENTS[row.machineNumber % REST_BAR_GRADIENTS.length];

    return (
      <div
        key={row.machineNumber}
        ref={setCardRef(row.machineNumber)}
        className={`relative rounded-2xl border-2 px-3 py-2 flex flex-col justify-between min-w-0 will-change-transform ${
          row.joined
            ? 'bg-white/95 border-sky-200 shadow-sm'
            : 'bg-white/45 border-slate-200/80 opacity-65'
        } ${surge ? 'animate-rank-surge border-amber-400 bg-amber-50' : ''}`}
      >
        {surge && (surge.movedUp || surge.gainedScore) && (
          <div className="absolute -top-3 right-2 pointer-events-none z-50 animate-badge-rise">
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500 text-white font-black text-[10px] border border-white shadow">
              <ArrowUp className="w-3 h-3 stroke-[3]" />
              {surge.movedUp ? 'VƯỢT!' : '+10'}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${
                row.joined ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-500'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {row.joined && row.rank ? row.rank : globalIndex + 1}
            </span>
            <div className="min-w-0 leading-tight">
              <div
                className={`font-extrabold text-sm xl:text-base truncate flex items-center gap-1 ${
                  row.joined ? 'text-sky-950' : 'text-slate-400'
                }`}
                title={row.name}
              >
                <span className="truncate">{row.name}</span>
                {row.joined && !row.connected && (
                  <WifiOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`font-black text-xl xl:text-2xl leading-none tabular-nums ${
                row.joined ? 'text-sky-900' : 'text-slate-400'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {row.joined ? row.score : '—'}
            </span>
            {row.joined && (
              <span className="text-[10px] font-bold text-sky-600 ml-0.5">đ</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex-1 h-2.5 rounded-full bg-sky-100/90 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${row.joined && row.score > 0 ? Math.max(8, pct) : 0}%`,
                background: barGrad,
              }}
            />
          </div>
          <span className="text-[11px] font-bold text-sky-700/90 whitespace-nowrap tabular-nums">
            {row.joined ? `${row.correctCount} đúng` : 'Trống'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full h-full px-4 py-3 md:px-6 md:py-3.5 gap-3 overflow-hidden">
      {/* Gameshow Header Bar */}
      <div className="card-3d-glass rounded-[1.8rem] px-5 py-2 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size="sm" />
          <div className="bg-sky-100 px-3.5 py-1 rounded-2xl border-2 border-sky-200 shrink-0">
            <div className="text-[10px] font-extrabold text-sky-600 uppercase leading-none">Mã phòng</div>
            <div
              className="text-2xl font-black text-sky-900 leading-tight tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {snapshot.code}
            </div>
          </div>
          <div className="min-w-0">
            <h2
              className="text-xl xl:text-2xl font-black text-sky-900 leading-tight truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {snapshot.phase === 'COUNTDOWN' ? 'CHUẨN BỊ BẮT ĐẦU!' : 'BẢNG XẾP HẠNG TRỰC TIẾP'}
            </h2>
            <p className="text-xs xl:text-sm font-bold text-sky-700 tabular-nums whitespace-nowrap">
              Đang thi: {snapshot.connectedCount}/25 học sinh · Lượt {snapshot.roundNumber}
            </p>
          </div>
        </div>

        {/* Giant Central Clock */}
        <div className="flex flex-col items-center gap-1 shrink-0 min-w-[210px]">
          <div
            className={`px-6 py-1 rounded-2xl font-black text-3xl xl:text-4xl leading-none tabular-nums shadow-inner border-2 transition-colors ${
              isUrgent
                ? 'bg-rose-500 text-white border-rose-300 animate-rainbow-pulse'
                : 'bg-amber-300 text-amber-950 border-amber-400'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {snapshot.phase === 'COUNTDOWN' ? '3-2-1' : formatClock(remainingSec)}
          </div>
          <div className="w-48 h-2.5 rounded-full bg-sky-100 overflow-hidden border border-sky-200">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${progressPct}%`,
                background: isUrgent
                  ? 'linear-gradient(90deg, #ff4d6d, #ff922b)'
                  : 'linear-gradient(90deg, #22c55e, #4ec5ff)',
              }}
            />
          </div>
        </div>

        {/* End Button + Audio Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              audioEngine.playButtonClick();
              onEndRound();
            }}
            className="btn-3d-red h-11 px-4 rounded-2xl text-white font-black text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>KẾT THÚC</span>
          </button>
          <TopAudioBar
            compact
            muted={muted}
            volume={volume}
            onToggleMute={onToggleMute}
            onVolumeChange={onVolumeChange}
          />
        </div>
      </div>

      {/* FEATURED BOLD TOP 5 SPOTLIGHT ROW */}
      <div className="shrink-0">
        <div className="flex items-center gap-2 mb-1.5 px-1">
          <Trophy className="w-5 h-5 text-amber-500 drop-shadow-sm" />
          <span
            className="font-black text-base xl:text-lg text-sky-950 tracking-wide"
            style={{
              fontFamily: 'var(--font-display)',
              textShadow: '0 2px 0 rgba(255,255,255,0.9)',
            }}
          >
            TOP 5 DẪN ĐẦU
          </span>
        </div>
        <div className="grid grid-cols-5 gap-3 xl:gap-4 items-stretch min-h-[150px] xl:min-h-[180px]">
          {top5Rows.map((row, idx) => renderTop5Card(row, idx))}
        </div>
      </div>

      {/* REMAINING 20 STUDENTS (5 columns x 4 rows) */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="text-xs xl:text-sm font-black text-sky-900/80 mb-1.5 px-1">
          Các bạn đang bám đuổi (Hạng 6 – 25)
        </div>
        <div className="flex-1 min-h-0 grid grid-cols-5 grid-rows-4 gap-2 xl:gap-2.5">
          {restRows.map((row, idx) => renderCompactRow(row, idx + 5))}
        </div>
      </div>
    </div>
  );
};
