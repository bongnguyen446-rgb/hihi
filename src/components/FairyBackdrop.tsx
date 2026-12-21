import React, { useMemo } from 'react';
import meadowBg from '../assets/images/fairy_meadow_bg_1797872371582.jpg';
import robotWave from '../assets/images/robot_mascot_wave_1797872370589.jpg';
import robotCheer from '../assets/images/robot_mascot_cheer_1797872371601.jpg';
import studentAvatar from '../assets/images/role_student_avatar_1797872372499.jpg';
import teacherAvatar from '../assets/images/role_teacher_avatar_1797872372948.jpg';
import celebrationBg from '../assets/images/celebration_stage_bg_1797872374488.jpg';

export const ASSET_PATHS = {
  meadowBg,
  robotWave,
  robotCheer,
  studentAvatar,
  teacherAvatar,
  celebrationBg,
};

interface Props {
  variant?: 'meadow' | 'celebration';
  showParticles?: boolean;
  dimmed?: boolean;
  children: React.ReactNode;
}

export const FairyBackdrop: React.FC<Props> = ({
  variant = 'meadow',
  showParticles = true,
  dimmed = false,
  children,
}) => {
  const bubbles = useMemo(
    () =>
      Array.from({ length: 12 }).map((_, i) => ({
        id: i,
        left: `${6 + ((i * 8.3) % 88)}%`,
        size: 16 + (i % 4) * 10,
        duration: 11 + (i % 5) * 3.2,
        delay: -(i * 2.1),
      })),
    []
  );

  const stars = useMemo(
    () =>
      Array.from({ length: 10 }).map((_, i) => ({
        id: i,
        left: `${8 + ((i * 9.1) % 84)}%`,
        top: `${8 + ((i * 11.7) % 44)}%`,
        size: 14 + (i % 3) * 8,
        duration: 2.2 + (i % 4) * 0.7,
        delay: -(i * 0.5),
      })),
    []
  );

  const bgUrl = variant === 'celebration' ? ASSET_PATHS.celebrationBg : ASSET_PATHS.meadowBg;

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{
        background:
          variant === 'celebration'
            ? 'linear-gradient(180deg, #4ec5ff 0%, #9be7ff 52%, #fef08a 100%)'
            : 'linear-gradient(180deg, #44c1ff 0%, #9ee7ff 58%, #8be06e 100%)',
      }}
    >
      {/* Generated 3D cartoon fairy-tale world backdrop */}
      <img
        src={bgUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
      />

      {dimmed && (
        <div className="absolute inset-0 bg-sky-100/20 backdrop-blur-[1px] pointer-events-none" />
      )}

      {/* Subtle twinkling stars */}
      {showParticles && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {stars.map((s) => (
            <svg
              key={s.id}
              viewBox="0 0 24 24"
              className="absolute animate-star-twinkle drop-shadow-sm"
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                animationDuration: `${s.duration}s`,
                animationDelay: `${s.delay}s`,
              }}
            >
              <path
                d="M12 1.5l3.09 6.26L22 8.77l-5 4.87 1.18 6.88L12 17.27l-6.18 3.25L7 13.64 2 8.77l6.91-1.01L12 1.5z"
                fill="#ffe066"
                stroke="#ffffff"
                strokeWidth="1.4"
              />
            </svg>
          ))}

          {/* Floating glossy soap bubbles */}
          {bubbles.map((b) => (
            <div
              key={b.id}
              className="absolute rounded-full animate-bubble-rise"
              style={{
                left: b.left,
                bottom: -60,
                width: b.size,
                height: b.size,
                background:
                  'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), rgba(180,235,255,0.32) 60%, rgba(255,180,220,0.35) 100%)',
                border: '1.5px solid rgba(255,255,255,0.75)',
                animationDuration: `${b.duration}s`,
                animationDelay: `${b.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 w-full h-full">{children}</div>
    </div>
  );
};
