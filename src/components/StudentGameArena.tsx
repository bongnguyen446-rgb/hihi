import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Star, Clock, Sparkles } from 'lucide-react';
import {
  ClickAckPayload,
  PRAISE_PHRASES,
  SpawnItem,
  formatClock,
} from '../../shared/gameTypes';
import { GameArtwork } from './GameArtwork';
import { ASSET_PATHS } from './FairyBackdrop';
import { TopAudioBar } from './TopAudioBar';
import { audioEngine } from '../utils/audioEngine';

interface BurstEffect {
  id: string;
  xPct: number;
  yPct: number;
  text: string;
  praise: string;
}

interface Props {
  studentName: string;
  score: number;
  correctCount: number;
  durationSec: number;
  remainingSec: number;
  schedule: SpawnItem[];
  claimedIds: Set<string>;
  startedAtMs: number;
  clockOffsetMs: number; // serverNow - clientNow
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onClickItem: (itemId: string) => Promise<ClickAckPayload | null>;
}

const STAR_ANGLES = [0, 60, 120, 180, 240, 300];

export const StudentGameArena: React.FC<Props> = ({
  studentName,
  score,
  correctCount,
  durationSec,
  remainingSec,
  schedule,
  claimedIds,
  startedAtMs,
  clockOffsetMs,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onClickItem,
}) => {
  const [elapsedMs, setElapsedMs] = useState(() => Math.max(0, Date.now() + clockOffsetMs - startedAtMs));
  const [poppingIds, setPoppingIds] = useState<Set<string>>(() => new Set());
  const [shakingIds, setShakingIds] = useState<Map<string, number>>(() => new Map());
  const [bursts, setBursts] = useState<BurstEffect[]>([]);
  const [mascotPraise, setMascotPraise] = useState<string | null>(null);
  const localClickedTargetsRef = useRef<Set<string>>(new Set());
  const praiseTimerRef = useRef<number | null>(null);
  const comboRef = useRef(0);
  const lastFinalTickRef = useRef<number | null>(null);

  // Reset local claimed guard for new rounds and sync with server claimedIds (e.g. reconnect)
  useEffect(() => {
    localClickedTargetsRef.current.clear();
    comboRef.current = 0;
    lastFinalTickRef.current = null;
  }, [startedAtMs]);

  useEffect(() => {
    for (const id of claimedIds) {
      localClickedTargetsRef.current.add(id);
    }
  }, [claimedIds]);

  // Smooth 60fps animation clock synced to authoritative server startedAtMs
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const serverNow = Date.now() + clockOffsetMs;
      setElapsedMs(Math.max(0, serverNow - startedAtMs));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [startedAtMs, clockOffsetMs]);

  useEffect(() => {
    return () => {
      if (praiseTimerRef.current) window.clearTimeout(praiseTimerRef.current);
    };
  }, []);

  // Only render items currently alive in the synchronized global schedule
  const visibleItems = useMemo(() => {
    return schedule.filter((item) => {
      if (elapsedMs < item.spawnAtMs || elapsedMs > item.despawnAtMs) return false;
      if (claimedIds.has(item.id) && !poppingIds.has(item.id)) return false;
      return true;
    });
  }, [schedule, elapsedMs, claimedIds, poppingIds]);

  const progressPct = Math.max(0, Math.min(100, (remainingSec / durationSec) * 100));
  const isUrgent = remainingSec <= 10;

  // Playful tick-tock cue for the exciting final 5 seconds
  useEffect(() => {
    const whole = Math.ceil(remainingSec);
    if (whole >= 1 && whole <= 5 && whole !== lastFinalTickRef.current) {
      lastFinalTickRef.current = whole;
      audioEngine.playFinalTick();
    }
  }, [remainingSec]);

  const triggerPraise = (text: string) => {
    setMascotPraise(text);
    if (praiseTimerRef.current) window.clearTimeout(praiseTimerRef.current);
    praiseTimerRef.current = window.setTimeout(() => {
      setMascotPraise(null);
    }, 1200);
  };

  const handleItemPointerDown = async (
    e: React.MouseEvent | React.PointerEvent,
    item: SpawnItem,
    currX: number,
    currY: number
  ) => {
    e.stopPropagation();
    // Require left mouse button for desktop mouse skill practice (touch also allowed!)
    if ('button' in e && e.button !== 0) return;
    audioEngine.unlock();

    // Prevent clicking the same target multiple times locally
    if (item.isTarget) {
      if (localClickedTargetsRef.current.has(item.id) || claimedIds.has(item.id)) {
        return;
      }
      localClickedTargetsRef.current.add(item.id);

      // Immediate juicy visual & audio feedback
      const praise = PRAISE_PHRASES[(correctCount + Math.floor(Math.random() * PRAISE_PHRASES.length)) % PRAISE_PHRASES.length];
      setPoppingIds((prev) => {
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      const burstId = `${item.id}_${Date.now()}`;
      setBursts((prev) => [
        ...prev,
        { id: burstId, xPct: currX, yPct: currY, text: '+10', praise },
      ]);
      comboRef.current += 1;
      audioEngine.playCorrect(comboRef.current);
      audioEngine.speakVi(praise);
      triggerPraise(praise);

      window.setTimeout(() => {
        setPoppingIds((prev) => {
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      }, 360);

      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 980);

      // Server authoritative validation
      const ack = await onClickItem(item.id);
      if (ack && !ack.accepted && !ack.duplicate) {
        // Reconcile rollback if somehow outside server window
        localClickedTargetsRef.current.delete(item.id);
      }
    } else {
      // Distractor clicked: gentle playful shake + soft cartoon boing, no penalty!
      comboRef.current = 0;
      audioEngine.playWrong();
      setShakingIds((prev) => {
        const next = new Map(prev);
        next.set(item.id, Date.now());
        return next;
      });
      window.setTimeout(() => {
        setShakingIds((prev) => {
          const next = new Map(prev);
          next.delete(item.id);
          return next;
        });
      }, 450);

      await onClickItem(item.id);
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Compact High-Legibility Top HUD */}
      <div className="relative z-30 px-4 pt-3 md:px-6 md:pt-3.5 flex items-center justify-between gap-3 pointer-events-auto">
        {/* Left: Student Name & Score */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="card-3d-glass h-14 px-5 rounded-2xl flex items-center border-2 border-sky-200 max-w-[230px]">
            <div
              className="text-xl md:text-2xl font-black text-sky-900 truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {studentName}
            </div>
          </div>

          <div className="h-14 px-5 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-400 border-[3px] border-white shadow-lg flex items-center gap-2.5">
            <Star className="w-7 h-7 fill-white text-amber-600 drop-shadow-sm" />
            <div className="leading-none">
              <div
                className="text-2xl md:text-3xl font-black text-amber-950 tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {score}
              </div>
              <div className="text-[10px] font-black uppercase text-amber-900/80">
                {correctCount} đúng
              </div>
            </div>
          </div>
        </div>

        {/* Center: Visual Timer & Colorful Progress Bar */}
        <div className="flex-1 max-w-md flex flex-col items-center gap-1.5">
          <div
            className={`px-5 py-1 rounded-2xl border-[3px] border-white shadow-lg flex items-center gap-2 font-black text-2xl md:text-3xl leading-none tabular-nums transition-colors ${
              isUrgent
                ? 'bg-rose-500 text-white animate-rainbow-pulse'
                : 'bg-white/95 text-sky-900'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Clock className={`w-6 h-6 ${isUrgent ? 'text-yellow-200' : 'text-orange-500'}`} />
            <span>{formatClock(remainingSec)}</span>
          </div>
          <div className="w-full h-4 rounded-full bg-white/80 p-0.5 shadow-inner border-2 border-white overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${progressPct}%`,
                background: isUrgent
                  ? 'linear-gradient(90deg, #ff4d6d, #ff922b)'
                  : progressPct > 45
                  ? 'linear-gradient(90deg, #22c55e, #4ec5ff)'
                  : 'linear-gradient(90deg, #f59e0b, #ffd43b)',
              }}
            />
          </div>
        </div>

        {/* Right: Audio & Fullscreen */}
        <TopAudioBar
          compact
          muted={muted}
          volume={volume}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
        />
      </div>

      {/* Floating Game Playfield (Strictly zero overlap, zero labels below images!) */}
      <div className="absolute inset-0 z-10 overflow-hidden">
        {visibleItems.map((item) => {
          const tSec = elapsedMs / 1000;
          const dx = Math.sin(tSec * item.driftFreqX + item.phaseOffset) * item.driftAmpX;
          const dy = Math.cos(tSec * item.driftFreqY + item.phaseOffset * 1.3) * item.driftAmpY;
          const rot = Math.sin(tSec * 1.15 + item.phaseOffset) * item.rotationAmp;

          // Strictly clamped inside safe viewport boundaries
          const currX = Math.max(6.5, Math.min(93.5, item.baseX + dx));
          const currY = Math.max(16.5, Math.min(89.5, item.baseY + dy));

          const isPopping = poppingIds.has(item.id);
          const isShaking = shakingIds.has(item.id);
          const ageMs = elapsedMs - item.spawnAtMs;
          const remainingLifeMs = item.despawnAtMs - elapsedMs;
          const isEntering = ageMs < 360;
          const isLeavingSoon = remainingLifeMs < 400 && !isPopping;

          return (
            <div
              key={item.id}
              className="absolute"
              style={{
                left: `${currX}%`,
                top: `${currY}%`,
                transform: 'translate3d(-50%, -50%, 0)',
                zIndex: isPopping ? 25 : 12,
                willChange: 'transform, left, top',
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => handleItemPointerDown(e, item, currX, currY)}
                aria-label="Chọn đồ vật"
                className={`relative rounded-full flex items-center justify-center transition-transform duration-100 hover:scale-110 active:scale-95 focus:outline-none ${
                  isPopping
                    ? 'animate-pop-out pointer-events-none'
                    : isShaking
                    ? 'animate-wrong-shake'
                    : isEntering
                    ? 'animate-pop-in'
                    : ''
                }`}
                style={{
                  width: `clamp(88px, ${7.4 * item.sizeScale}vw, 128px)`,
                  height: `clamp(88px, ${7.4 * item.sizeScale}vw, 128px)`,
                  opacity: isLeavingSoon ? Math.max(0.15, remainingLifeMs / 400) : 1,
                  filter: 'drop-shadow(0 8px 12px rgba(20, 65, 110, 0.24))',
                  transform: `rotate(${rot.toFixed(1)}deg)`,
                  background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.68), rgba(255,255,255,0.18) 65%, transparent 72%)',
                }}
              >
                <GameArtwork
                  itemKey={item.itemKey}
                  variant={item.variant}
                  className="w-[90%] h-[90%] pointer-events-none"
                />
              </button>
            </div>
          );
        })}

        {/* Celebration +10 & Stars Popups */}
        {bursts.map((b) => (
          <div
            key={b.id}
            className="absolute pointer-events-none z-40"
            style={{ left: `${b.xPct}%`, top: `${b.yPct}%` }}
          >
            {/* Radial shooting stars */}
            {STAR_ANGLES.map((deg) => (
              <div
                key={deg}
                className="absolute w-6 h-6 -left-3 -top-3"
                style={{
                  transform: `rotate(${deg}deg) translateY(-48px)`,
                  transition: 'all 0.35s ease-out',
                }}
              >
                <Sparkles className="w-6 h-6 text-yellow-300 fill-yellow-300 drop-shadow-md animate-ping" />
              </div>
            ))}
            <div className="animate-score-float text-center whitespace-nowrap">
              <div
                className="font-black text-4xl md:text-5xl text-[#ffe14d] leading-none"
                style={{
                  fontFamily: 'var(--font-display)',
                  WebkitTextStroke: '3px #ffffff',
                  paintOrder: 'stroke fill',
                  textShadow: '0 4px 0 #d95e00',
                }}
              >
                {b.text}
              </div>
              <div className="mt-0.5 inline-block bg-emerald-500 text-white font-black text-sm px-3 py-0.5 rounded-full shadow-md border-2 border-white">
                {b.praise}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tiny cheering Robot Mascot buddy in bottom-left corner */}
      <div className="hidden md:flex items-end gap-2 absolute left-4 bottom-3 z-20 pointer-events-none">
        <div
          className={`w-16 h-16 rounded-2xl overflow-hidden border-[3px] border-white shadow-xl bg-sky-100 ${
            mascotPraise ? 'animate-mascot-cheer' : 'animate-mascot-wave'
          }`}
        >
          <img
            src={mascotPraise ? ASSET_PATHS.robotCheer : ASSET_PATHS.robotWave}
            alt="Robot cổ vũ"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        {mascotPraise && (
          <div className="bg-white/95 border-2 border-amber-300 rounded-2xl px-3.5 py-1.5 shadow-lg mb-4 animate-pop-in">
            <span className="font-black text-orange-600 text-base whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
              {mascotPraise}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
