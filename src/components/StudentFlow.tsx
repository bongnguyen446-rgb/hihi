import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Volume2, LogOut, Star, Award, ArrowRight, Delete, Users } from 'lucide-react';
import {
  ClickAckPayload,
  RoomSnapshot,
  SpawnItem,
  TARGET_DEVICE_KEYS,
} from '../../shared/gameTypes';
import { FairyBackdrop, ASSET_PATHS } from './FairyBackdrop';
import { TopAudioBar } from './TopAudioBar';
import { StudentGameArena } from './StudentGameArena';
import { FriendBadge, GameArtwork } from './GameArtwork';
import { BrandLogo } from './BrandLogo';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  initialRoomCode: string;
  joined: boolean;
  studentName: string;
  score: number;
  correctCount: number;
  snapshot: RoomSnapshot | null;
  schedule: SpawnItem[];
  claimedIds: Set<string>;
  clockOffsetMs: number;
  remainingSec: number;
  joinError: string | null;
  joining: boolean;
  roomLookupInfo: { found: boolean; playerCount: number } | null;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onLookupRoom: (code: string) => void;
  onJoinRoom: (code: string, studentName: string) => void;
  onLeaveRoom: () => void;
  onClickItem: (itemId: string) => Promise<ClickAckPayload | null>;
  onHome: () => void;
}

export const StudentFlow: React.FC<Props> = ({
  initialRoomCode,
  joined,
  studentName,
  score,
  correctCount,
  snapshot,
  schedule,
  claimedIds,
  clockOffsetMs,
  remainingSec,
  joinError,
  joining,
  roomLookupInfo,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onLookupRoom,
  onJoinRoom,
  onLeaveRoom,
  onClickItem,
  onHome,
}) => {
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [nameInput, setNameInput] = useState(studentName || '');
  const [countdownNum, setCountdownNum] = useState<number | 'GO'>(3);

  useEffect(() => {
    if (initialRoomCode && !roomCode) {
      setRoomCode(initialRoomCode);
    }
  }, [initialRoomCode, roomCode]);

  useEffect(() => {
    if (!joined && roomCode.length >= 4) {
      onLookupRoom(roomCode);
    }
  }, [roomCode, joined, onLookupRoom]);

  // Speak friendly waiting prompt once entering lobby
  useEffect(() => {
    if (joined && snapshot?.phase === 'LOBBY') {
      audioEngine.speakVi('Bé hãy chờ thầy cô bắt đầu trò chơi nhé!', { force: true });
    }
  }, [joined, snapshot?.phase, snapshot?.roundNumber]);

  // Drive crisp 3 - 2 - 1 - GO countdown visuals & sound
  useEffect(() => {
    if (!joined || snapshot?.phase !== 'COUNTDOWN' || !snapshot.countdownEndsAtMs) return;

    let lastShown: number | 'GO' | null = null;
    const interval = window.setInterval(() => {
      const serverNow = Date.now() + clockOffsetMs;
      const msLeft = snapshot.countdownEndsAtMs! - serverNow;
      let nextVal: number | 'GO';
      if (msLeft > 2400) nextVal = 3;
      else if (msLeft > 1400) nextVal = 2;
      else if (msLeft > 450) nextVal = 1;
      else nextVal = 'GO';

      if (nextVal !== lastShown) {
        lastShown = nextVal;
        setCountdownNum(nextVal);
        if (nextVal === 'GO') {
          audioEngine.playGoFanfare();
          audioEngine.speakVi('Bắt đầu!', { force: true });
        } else {
          audioEngine.playCountdownTick(nextVal);
          audioEngine.speakVi(nextVal === 3 ? 'Ba!' : nextVal === 2 ? 'Hai!' : 'Một!', {
            force: true,
          });
        }
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [joined, snapshot?.phase, snapshot?.countdownEndsAtMs, clockOffsetMs]);

  // Trigger joyful confetti when round ends
  useEffect(() => {
    if (!joined || snapshot?.phase !== 'ENDED') return;
    confetti({
      particleCount: 90,
      spread: 85,
      origin: { y: 0.65 },
      colors: ['#ffd43b', '#4ec5ff', '#ff8cc6', '#5ce679', '#ff922b'],
    });
  }, [joined, snapshot?.phase]);

  // ---- VIEW 1: SIMPLE, JOYFUL JOIN SCREEN (Only Name + Room Code!) ----
  if (!joined || !snapshot) {
    const trimmedName = nameInput.trim();
    const canJoin = trimmedName.length > 0 && roomCode.length >= 4 && !joining;

    const handleDigit = (d: string) => {
      audioEngine.unlock();
      audioEngine.playDigitPop(parseInt(d, 10) || 0);
      if (roomCode.length < 4) {
        setRoomCode((prev) => prev + d);
      }
    };

    const handleBackspace = () => {
      audioEngine.playButtonClick();
      setRoomCode((prev) => prev.slice(0, -1));
    };

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!canJoin) return;
      audioEngine.unlock();
      audioEngine.playButtonClick();
      onJoinRoom(roomCode, trimmedName);
    };

    return (
      <FairyBackdrop variant="meadow" showParticles dimmed>
        <div className="flex flex-col w-full h-full px-5 py-3.5 md:px-8 md:py-4 gap-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo size="sm" />
              <h1
                className="game-title-stroke font-black text-2xl md:text-3xl text-[#ffe14d] whitespace-nowrap truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                VÀO LỚP HỌC VUI NHỘN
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

          {/* Centered Friendly Join Card */}
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-4xl flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-8">
              {/* Robot Mascot Guide */}
              <div className="hidden lg:flex flex-col items-center shrink-0 w-56">
                <div className="relative bg-white/95 rounded-3xl px-4 py-2.5 shadow-lg border-2 border-sky-200 mb-3 text-center">
                  <p className="text-sky-800 font-extrabold text-base leading-snug">
                    Bé nhập tên và mã phòng là vào chơi ngay!
                  </p>
                  <div className="absolute left-1/2 -bottom-2.5 -translate-x-1/2 w-5 h-5 bg-white border-r-2 border-b-2 border-sky-200 rotate-45" />
                </div>
                <div className="w-48 h-48 rounded-[2.2rem] overflow-hidden shadow-2xl border-[5px] border-white bg-sky-100 animate-mascot-wave">
                  <img
                    src={ASSET_PATHS.robotWave}
                    alt="Robot hướng dẫn"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Clean 2-Step Join Card */}
              <form
                onSubmit={handleSubmit}
                className="w-full max-w-md card-3d-glass rounded-[2.2rem] p-6 flex flex-col items-center gap-4"
              >
                {/* 1. Student Name */}
                <div className="w-full text-center">
                  <label
                    htmlFor="student-name-input"
                    className="text-xl font-black text-sky-900 block mb-1.5"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    1. Tên của bé
                  </label>
                  <input
                    id="student-name-input"
                    type="text"
                    maxLength={24}
                    autoFocus
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Ví dụ: Bé Na, Minh Khôi..."
                    autoComplete="off"
                    className="w-full h-14 rounded-2xl bg-sky-50 border-[3px] border-sky-300 px-4 text-center font-black text-2xl text-sky-950 placeholder:text-sky-400 placeholder:font-bold focus:outline-none focus:border-orange-500 shadow-inner"
                  />
                </div>

                {/* 2. Room Code */}
                <div className="w-full text-center">
                  <div className="flex items-center justify-center gap-2 mb-1.5">
                    <span
                      className="text-xl font-black text-sky-900"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      2. Mã phòng
                    </span>
                    {roomCode.length >= 4 && roomLookupInfo?.found && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        {roomLookupInfo.playerCount}/25
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="0000"
                    aria-label="Mã phòng"
                    className="w-56 h-16 rounded-2xl bg-amber-100 border-4 border-amber-300 text-center font-black text-4xl tracking-[0.28em] text-sky-950 focus:outline-none focus:border-orange-500 tabular-nums shadow-inner"
                    style={{ fontFamily: 'var(--font-display)' }}
                  />
                </div>

                {/* Kid-friendly numeric keypad */}
                <div className="grid grid-cols-3 gap-2 w-full max-w-[270px]">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDigit(d)}
                      className="btn-3d-white h-11 rounded-2xl font-black text-2xl text-sky-900"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playButtonClick();
                      setRoomCode('');
                    }}
                    className="btn-3d-white h-11 rounded-2xl font-black text-sm text-rose-600"
                  >
                    Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="btn-3d-white h-11 rounded-2xl font-black text-2xl text-sky-900"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className="btn-3d-white h-11 rounded-2xl flex items-center justify-center text-sky-700"
                    aria-label="Xóa một số"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>

                {joinError && (
                  <div className="w-full bg-rose-50 border-2 border-rose-300 text-rose-700 font-extrabold text-sm rounded-2xl px-4 py-2 text-center">
                    {joinError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!canJoin}
                  className={`btn-3d-green w-full py-4 rounded-2xl text-white font-black text-2xl md:text-3xl flex items-center justify-center gap-2.5 ${
                    !canJoin ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <span>{joining ? 'ĐANG VÀO...' : 'VÀO PHÒNG'}</span>
                  <ArrowRight className="w-7 h-7" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </FairyBackdrop>
    );
  }

  // ---- VIEW 2: WAITING LOBBY ----
  if (snapshot.phase === 'LOBBY') {
    return (
      <FairyBackdrop variant="meadow" showParticles>
        <div className="flex flex-col w-full h-full px-6 py-4 gap-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => {
                  audioEngine.playButtonClick();
                  onLeaveRoom();
                }}
                className="btn-3d-white h-11 px-4 rounded-2xl text-sky-800 font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span>Đổi tên / phòng</span>
              </button>
            </div>

            <div
              className="bg-white/95 border-[3px] border-sky-200 px-5 py-1.5 rounded-2xl shadow-md font-black text-sky-900 text-lg tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Phòng {snapshot.code}
            </div>

            <TopAudioBar
              muted={muted}
              volume={volume}
              onToggleMute={onToggleMute}
              onVolumeChange={onVolumeChange}
            />
          </div>

          {/* Center Cheerful Waiting Room */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center gap-6 max-w-6xl w-full mx-auto">
            {/* Waving Robot + Voice Message */}
            <div className="flex flex-col items-center text-center gap-3 max-w-sm">
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playButtonClick();
                  audioEngine.speakVi('Bé hãy chờ thầy cô bắt đầu trò chơi nhé!', { force: true });
                }}
                className="relative bg-white/95 border-4 border-sky-200 rounded-3xl px-5 py-3.5 shadow-xl hover:scale-[1.02] transition-transform"
              >
                <div className="flex items-center justify-center gap-2 text-orange-500 mb-1">
                  <Volume2 className="w-5 h-5" />
                  <span className="text-xs font-black uppercase">Nhấn để nghe lại</span>
                </div>
                <p
                  className="text-2xl font-black text-sky-900 leading-snug"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Bé hãy chờ thầy cô bắt đầu trò chơi nhé!
                </p>
              </button>

              <div className="w-48 h-48 md:w-56 md:h-56 rounded-[2.4rem] overflow-hidden border-[6px] border-white shadow-2xl bg-sky-100 animate-mascot-wave">
                <img
                  src={ASSET_PATHS.robotWave}
                  alt="Robot vẫy tay chào bé"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div
                className="bg-gradient-to-b from-yellow-300 to-amber-400 border-4 border-white rounded-2xl px-7 py-2 shadow-lg font-black text-3xl text-amber-950 max-w-xs truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {studentName}
              </div>
            </div>

            {/* Right: Friends Joined + Visual Goal Reminder */}
            <div className="flex-1 w-full max-w-2xl flex flex-col gap-4">
              {/* Target 5 Devices Visual Reminder */}
              <div className="card-3d-glass rounded-[2rem] p-4 text-center">
                <div
                  className="text-lg font-black text-emerald-700 mb-2"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Nháy chuột vào 5 bạn thiết bị máy tính này nhé!
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {TARGET_DEVICE_KEYS.map((key, idx) => (
                    <div
                      key={key}
                      className="bg-sky-50 border-2 border-emerald-300 rounded-2xl p-2 flex items-center justify-center aspect-square shadow-sm animate-float-gentle"
                      style={{ animationDelay: `${idx * 0.2}s` }}
                    >
                      <GameArtwork itemKey={key} variant={idx % 4} className="w-16 h-16" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Friends already in room */}
              <div className="card-3d-glass rounded-[2rem] p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <div
                    className="text-lg font-black text-sky-900"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Các bạn đã tham gia
                  </div>
                  <span className="font-black text-emerald-700 tabular-nums text-base">
                    {snapshot.connectedCount}/25
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {snapshot.students.map((s) => {
                    const isSelf = s.name === studentName;
                    return (
                      <div
                        key={s.machineNumber}
                        className={`flex items-center gap-2 rounded-2xl pr-3.5 pl-1 py-1 border-2 ${
                          isSelf
                            ? 'bg-amber-100 border-amber-400 shadow-sm'
                            : 'bg-white border-sky-200'
                        }`}
                      >
                        <FriendBadge avatarIndex={s.avatarIndex} size={36} />
                        <span className="font-black text-base text-sky-950 truncate max-w-[140px]">
                          {s.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </FairyBackdrop>
    );
  }

  // ---- VIEW 3: SYNCHRONIZED 3 - 2 - 1 COUNTDOWN ----
  if (snapshot.phase === 'COUNTDOWN') {
    return (
      <FairyBackdrop variant="meadow" showParticles>
        <div className="w-full h-full flex flex-col items-center justify-center gap-4">
          <div
            key={String(countdownNum)}
            className="animate-countdown-bounce countdown-stroke font-black text-[#ffe14d] leading-none"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: countdownNum === 'GO' ? 'clamp(4.5rem, 12vw, 9rem)' : 'clamp(8rem, 22vw, 15rem)',
            }}
          >
            {countdownNum === 'GO' ? 'CHƠI NÀO!' : countdownNum}
          </div>
          <div className="bg-white/90 px-6 py-2 rounded-full border-[3px] border-sky-200 shadow-lg font-black text-sky-800 text-xl">
            Tìm nhanh 5 thiết bị máy tính nào!
          </div>
        </div>
      </FairyBackdrop>
    );
  }

  // ---- VIEW 4: ACTIVE GAMEPLAY ----
  if (snapshot.phase === 'PLAYING' && snapshot.startedAtMs) {
    if (schedule.length === 0) {
      return (
        <FairyBackdrop variant="meadow" showParticles>
          <div className="w-full h-full flex flex-col items-center justify-center gap-4">
            <div className="card-3d-glass px-8 py-6 rounded-[2rem] text-center">
              <div
                className="text-3xl font-black text-sky-900 animate-pulse"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Đang mở trò chơi...
              </div>
              <p className="mt-1 text-base font-bold text-sky-700">
                Bé chờ xíu nhé!
              </p>
            </div>
          </div>
        </FairyBackdrop>
      );
    }
    return (
      <FairyBackdrop variant="meadow" showParticles={false}>
        <StudentGameArena
          studentName={studentName}
          score={score}
          correctCount={correctCount}
          durationSec={snapshot.settings.durationSec}
          remainingSec={remainingSec}
          schedule={schedule}
          claimedIds={claimedIds}
          startedAtMs={snapshot.startedAtMs}
          clockOffsetMs={clockOffsetMs}
          muted={muted}
          volume={volume}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
          onClickItem={onClickItem}
        />
      </FairyBackdrop>
    );
  }

  // ---- VIEW 5: CELEBRATION END ----
  return (
    <FairyBackdrop variant="celebration" showParticles>
      <div className="flex flex-col w-full h-full px-6 py-4 gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <button
              type="button"
              onClick={() => {
                audioEngine.playButtonClick();
                onLeaveRoom();
              }}
              className="btn-3d-white h-11 px-4 rounded-2xl text-sky-800 font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Rời phòng</span>
            </button>
          </div>

          <TopAudioBar
            muted={muted}
            volume={volume}
            onToggleMute={onToggleMute}
            onVolumeChange={onVolumeChange}
          />
        </div>

        <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-44 h-44 md:w-52 md:h-52 rounded-[2.4rem] overflow-hidden border-[6px] border-white shadow-2xl bg-sky-100 animate-mascot-cheer">
            <img
              src={ASSET_PATHS.robotCheer}
              alt="Robot chúc mừng bé"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <h1
            className="game-title-stroke font-black text-[#ffe14d] leading-tight"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.2rem, 4.8vw, 3.8rem)',
            }}
          >
            SIÊU NHÍ CÔNG NGHỆ!
          </h1>

          <div className="card-3d-glass rounded-[2.2rem] px-8 py-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="flex flex-col items-center max-w-[220px]">
              <div className="text-xs font-black uppercase text-sky-600">Tên của bé</div>
              <div
                className="text-3xl font-black text-sky-900 truncate max-w-full"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {studentName}
              </div>
            </div>

            <div className="hidden sm:block w-px h-14 bg-sky-200" />

            <div className="flex items-center gap-2.5">
              <Star className="w-10 h-10 fill-amber-400 text-amber-500 drop-shadow-sm" />
              <div className="text-left">
                <div className="text-xs font-black uppercase text-amber-700">Tổng điểm</div>
                <div
                  className="text-5xl font-black text-orange-600 leading-none tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {score}
                </div>
              </div>
            </div>

            <div className="hidden sm:block w-px h-14 bg-sky-200" />

            <div className="flex items-center gap-2.5">
              <Award className="w-10 h-10 text-emerald-500" />
              <div className="text-left">
                <div className="text-xs font-black uppercase text-emerald-700">Thiết bị tìm đúng</div>
                <div
                  className="text-5xl font-black text-emerald-600 leading-none tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {correctCount}
                </div>
              </div>
            </div>
          </div>

          <p className="bg-white/90 px-6 py-2 rounded-full border-2 border-white shadow-md font-extrabold text-sky-800 text-lg">
            Bé làm giỏi lắm! Chờ thầy cô mở lượt chơi tiếp theo nhé!
          </p>
        </div>
      </div>
    </FairyBackdrop>
  );
};
