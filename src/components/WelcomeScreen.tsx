import React, { useEffect, useState } from 'react';
import { Music } from 'lucide-react';
import { FairyBackdrop, ASSET_PATHS } from './FairyBackdrop';
import { TopAudioBar } from './TopAudioBar';
import { BrandLogo } from './BrandLogo';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onSelectRole: (role: 'student' | 'teacher') => void;
}

export const WelcomeScreen: React.FC<Props> = ({
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onSelectRole,
}) => {
  const [musicActive, setMusicActive] = useState(() => audioEngine.isRunning());

  useEffect(() => {
    return audioEngine.subscribe(setMusicActive);
  }, []);

  const handlePick = (role: 'student' | 'teacher') => {
    audioEngine.unlock();
    audioEngine.playButtonClick();
    onSelectRole(role);
  };

  const handleToggleFunMusic = () => {
    audioEngine.unlock();
    if (muted) {
      onToggleMute();
    } else {
      audioEngine.setMusicMode('lobby');
      audioEngine.playSoundPreview();
    }
  };

  return (
    <FairyBackdrop variant="meadow" showParticles>
      <div className="flex flex-col w-full h-full px-6 py-4 md:px-10 md:py-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size="lg" />

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleFunMusic}
              className={`h-11 px-4 rounded-2xl flex items-center gap-2 font-extrabold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-transform active:translate-y-0.5 ${
                musicActive && !muted
                  ? 'btn-3d-white text-emerald-700 border-2 border-emerald-300'
                  : 'btn-3d-orange text-white animate-pulse'
              }`}
            >
              <Music className={`w-5 h-5 ${musicActive && !muted ? 'text-emerald-500 animate-bounce' : 'text-white'}`} />
              <span>{musicActive && !muted ? 'Nhạc vui đang phát' : 'Bật nhạc vui!'}</span>
            </button>

            <TopAudioBar
              muted={muted}
              volume={volume}
              onToggleMute={onToggleMute}
              onVolumeChange={onVolumeChange}
            />
          </div>
        </div>

        {/* Main hero composition */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-5 md:gap-7 py-2">
          {/* Title lockup */}
          <div className="text-center max-w-4xl">
            <h1
              className="game-title-stroke font-black tracking-tight leading-[1.05] text-[#ffe14d]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.5rem, 5.2vw, 4.7rem)',
                textWrap: 'balance',
              }}
            >
              BÉ TINH MẮT – NHANH TAY
            </h1>
          </div>

          {/* Mascot + 2 giant role cards */}
          <div className="w-full max-w-5xl flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-8">
            {/* Waving 3D Robot Mascot */}
            <div className="hidden lg:flex flex-col items-center shrink-0 w-60">
              <div className="relative bg-white/95 rounded-3xl px-4 py-2.5 shadow-lg border-2 border-sky-200 mb-3 text-center">
                <p className="text-sky-800 font-extrabold text-base leading-snug">
                  Chào bé! Mình cùng tìm thiết bị máy tính nhé!
                </p>
                <div className="absolute left-1/2 -bottom-2.5 -translate-x-1/2 w-5 h-5 bg-white border-r-2 border-b-2 border-sky-200 rotate-45" />
              </div>
              <div className="w-52 h-52 rounded-[2.2rem] overflow-hidden shadow-2xl border-[5px] border-white bg-sky-100 animate-mascot-wave">
                <img
                  src={ASSET_PATHS.robotWave}
                  alt="Robot hướng dẫn vẫy tay chào"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Two Huge 3D Role Selection Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch justify-center gap-6 w-full max-w-2xl">
              {/* HỌC SINH */}
              <button
                type="button"
                onClick={() => handlePick('student')}
                className="group flex-1 card-3d-glass rounded-[2.2rem] p-5 md:p-6 flex flex-col items-center gap-4 transition-transform duration-200 hover:-translate-y-2 active:translate-y-1 cursor-pointer focus-visible:outline-4 focus-visible:outline-yellow-400"
              >
                <div className="w-36 h-36 md:w-44 md:h-44 rounded-[1.8rem] overflow-hidden border-[5px] border-sky-200 bg-sky-100 shadow-inner transition-transform duration-200 group-hover:scale-105">
                  <img
                    src={ASSET_PATHS.studentAvatar}
                    alt="Nhân vật học sinh"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="btn-3d-orange w-full py-3.5 px-6 rounded-2xl text-white font-black text-2xl md:text-3xl tracking-wide whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
                  HỌC SINH
                </div>
              </button>

              {/* GIÁO VIÊN */}
              <button
                type="button"
                onClick={() => handlePick('teacher')}
                className="group flex-1 card-3d-glass rounded-[2.2rem] p-5 md:p-6 flex flex-col items-center gap-4 transition-transform duration-200 hover:-translate-y-2 active:translate-y-1 cursor-pointer focus-visible:outline-4 focus-visible:outline-sky-400"
              >
                <div className="w-36 h-36 md:w-44 md:h-44 rounded-[1.8rem] overflow-hidden border-[5px] border-amber-200 bg-amber-50 shadow-inner transition-transform duration-200 group-hover:scale-105">
                  <img
                    src={ASSET_PATHS.teacherAvatar}
                    alt="Nhân vật giáo viên"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="btn-3d-blue w-full py-3.5 px-6 rounded-2xl text-white font-black text-2xl md:text-3xl tracking-wide whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
                  GIÁO VIÊN
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </FairyBackdrop>
  );
};
