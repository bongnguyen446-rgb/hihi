import React from 'react';
import { CuteAnimalIconKey, GameItemKey, getAnimalMetaByName } from '../../shared/gameTypes';

interface Props {
  itemKey: GameItemKey;
  variant?: number;
  className?: string;
}

const OUTLINE = '#2b3b59';

const MOUSE_PALETTES = [
  { body: '#4ec5ff', shade: '#1888d8', accent: '#ffe066', wheel: '#ffffff', cord: false, shape: 'oval' },
  { body: '#ff8cc6', shade: '#e04894', accent: '#fff0f7', wheel: '#ffe066', cord: false, shape: 'ergo' },
  { body: '#69e29c', shade: '#28a962', accent: '#e8fff1', wheel: '#ff922b', cord: true, shape: 'classic' },
  { body: '#4f628e', shade: '#2c3a5e', accent: '#4de8ff', wheel: '#4de8ff', cord: true, shape: 'sport' },
] as const;

const KEYBOARD_PALETTES = [
  { body: '#f0f7ff', rim: '#74c0fc', shade: '#339af0', key: '#ffffff', accent: '#ff922b', space: '#74c0fc' },
  { body: '#fff0f6', rim: '#ff8cc6', shade: '#e64980', key: '#ffffff', accent: '#fcc419', space: '#ff8cc6' },
  { body: '#fff9db', rim: '#ffd43b', shade: '#f08c00', key: '#ffffff', accent: '#40c057', space: '#63e6be' },
  { body: '#4a5c7e', rim: '#6b7fa6', shade: '#2b3854', key: '#dbe4f5', accent: '#ff6b6b', space: '#4ec5ff' },
] as const;

const MONITOR_PALETTES = [
  { frame: '#d8e4f2', side: '#8da4c4', stand: '#9fb4d1', screen1: '#4ec5ff', screen2: '#80ffdb', dot: '#ff6b6b' },
  { frame: '#4ec5ff', side: '#1c7ed6', stand: '#228be6', screen1: '#a5f3fc', screen2: '#fef08a', dot: '#ffe066' },
  { frame: '#63e6be', side: '#20c997', stand: '#12b886', screen1: '#e0f2fe', screen2: '#bbf7d0', dot: '#ff8cc6' },
  { frame: '#ff9e66', side: '#e8590c', stand: '#f76707', screen1: '#dbeafe', screen2: '#fde68a', dot: '#38bdf8' },
] as const;

const SPEAKER_PALETTES = [
  { body: '#4ec5ff', shade: '#1971c2', ring: '#ffe066', cone: '#1f2d47', twin: true },
  { body: '#ff9e4f', shade: '#c95e12', ring: '#fff3bf', cone: '#3b2618', twin: false },
  { body: '#ff8cc6', shade: '#c2255c', ring: '#ffffff', cone: '#3b1f33', twin: true },
  { body: '#52658a', shade: '#293550', ring: '#4de8ff', cone: '#151c2e', twin: true },
] as const;

const LAPTOP_PALETTES = [
  { body: '#dce6f5', shade: '#8fa6c9', screen1: '#5ad1ff', screen2: '#b2f2ff', deck: '#f8fbff', keys: '#a5b9d4' },
  { body: '#4ec5ff', shade: '#1864ab', screen1: '#fff3bf', screen2: '#74c0fc', deck: '#d0ebff', keys: '#4dabf7' },
  { body: '#ff99cc', shade: '#c2255c', screen1: '#e0f2fe', screen2: '#fbcfe8', deck: '#fff0f6', keys: '#f783ac' },
  { body: '#63e6be', shade: '#099268', screen1: '#fef9c3', screen2: '#bae6fd', deck: '#e6fcf5', keys: '#38d9a9' },
] as const;

export const GameArtwork: React.FC<Props> = React.memo(({ itemKey, variant = 0, className = 'w-full h-full' }) => {
  const v = Math.abs(variant);

  switch (itemKey) {
    // =========================================================================
    // 5 TARGET COMPUTER DEVICES (4 distinct shape/color variants each!)
    // =========================================================================
    case 'mouse': {
      const p = MOUSE_PALETTES[v % 4];
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="108" rx="28" ry="6" fill="rgba(22,52,92,0.18)" />
          {p.cord && (
            <path
              d="M60 28 C60 12, 82 10, 86 20 C90 30, 102 18, 100 8"
              fill="none"
              stroke={OUTLINE}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          )}
          {/* Main 3D mouse shell */}
          <path
            d={
              p.shape === 'ergo'
                ? 'M34 52 C32 30, 48 24, 62 24 C78 24, 90 34, 88 56 L86 82 C84 98, 72 104, 58 104 C42 104, 32 95, 32 80 Z'
                : p.shape === 'sport'
                ? 'M36 44 L44 26 L76 26 L84 44 L86 82 C86 98, 74 105, 60 105 C46 105, 34 98, 34 82 Z'
                : 'M34 52 C34 32, 46 24, 60 24 C74 24, 86 32, 86 52 L86 80 C86 97, 74 104, 60 104 C46 104, 34 97, 34 80 Z'
            }
            fill={p.body}
            stroke={OUTLINE}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          {/* Lower side 3D shading */}
          <path
            d="M36 74 C44 92, 76 92, 84 74 L84 82 C84 96, 73 102, 60 102 C47 102, 36 96, 36 82 Z"
            fill={p.shade}
            opacity="0.55"
          />
          {/* Button split lines */}
          <path d="M35 55 Q60 61 85 55" fill="none" stroke={OUTLINE} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="60" y1="26" x2="60" y2="57" stroke={OUTLINE} strokeWidth="3.5" />
          {/* Scroll wheel */}
          <rect x="54.5" y="34" width="11" height="19" rx="5.5" fill={p.wheel} stroke={OUTLINE} strokeWidth="3" />
          {/* Subtle LED/accent stripe */}
          <circle cx="60" cy="86" r="4" fill={p.accent} opacity="0.95" />
          {/* Glossy highlight */}
          <ellipse cx="45" cy="41" rx="4.5" ry="9" transform="rotate(14 45 41)" fill="#ffffff" opacity="0.6" />
          <ellipse cx="44" cy="70" rx="3" ry="6" fill="#ffffff" opacity="0.35" />
        </svg>
      );
    }

    case 'keyboard': {
      const p = KEYBOARD_PALETTES[v % 4];
      const rows = [0, 1, 2];
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="100" rx="48" ry="6" fill="rgba(22,52,92,0.18)" />
          {/* Tiny cable stub */}
          <path d="M60 32 C60 20, 74 16, 78 24" fill="none" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
          {/* Keyboard base 3D lip */}
          <rect x="8" y="36" width="104" height="58" rx="14" fill={p.shade} stroke={OUTLINE} strokeWidth="4.5" />
          <rect x="8" y="30" width="104" height="54" rx="14" fill={p.body} stroke={OUTLINE} strokeWidth="4.5" />
          {/* Inner recessed tray */}
          <rect x="14" y="37" width="92" height="40" rx="9" fill={p.rim} opacity="0.5" />
          {/* Sculpted keys */}
          {rows.map((r) =>
            Array.from({ length: r === 2 ? 7 : 8 }).map((_, c) => {
              const isEnter = r === 1 && c === 7;
              const isEsc = r === 0 && c === 0;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={17 + c * 11}
                  y={40 + r * 10}
                  width={isEnter ? 10 : 8.5}
                  height={7.5}
                  rx="2.2"
                  fill={isEnter ? p.accent : isEsc ? p.space : p.key}
                  stroke={OUTLINE}
                  strokeWidth="1.8"
                />
              );
            })
          )}
          {/* Bottom spacebar row */}
          <rect x="17" y="70" width="14" height="7.5" rx="2.2" fill={p.key} stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="34" y="70" width="46" height="7.5" rx="2.8" fill={p.space} stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="83" y="70" width="19" height="7.5" rx="2.2" fill={p.accent} stroke={OUTLINE} strokeWidth="1.8" />
          {/* Top gloss */}
          <line x1="20" y1="34" x2="54" y2="34" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    }

    case 'monitor': {
      const p = MONITOR_PALETTES[v % 4];
      const gradId = `monGrad_${v}`;
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={p.screen1} />
              <stop offset="100%" stopColor={p.screen2} />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="108" rx="34" ry="6" fill="rgba(22,52,92,0.18)" />
          {/* Desktop stand neck & base */}
          <rect x="52" y="80" width="16" height="19" rx="3" fill={p.side} stroke={OUTLINE} strokeWidth="4" />
          <path d="M34 102 C34 94, 46 92, 60 92 C74 92, 86 94, 86 102 Z" fill={p.stand} stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
          {/* Monitor outer shell 3D */}
          <rect x="12" y="18" width="96" height="68" rx="13" fill={p.side} stroke={OUTLINE} strokeWidth="4.5" />
          <rect x="12" y="14" width="96" height="64" rx="13" fill={p.frame} stroke={OUTLINE} strokeWidth="4.5" />
          {/* Screen glass */}
          <rect x="20" y="22" width="80" height="46" rx="7" fill={`url(#${gradId})`} stroke={OUTLINE} strokeWidth="3" />
          {/* Cute minimal desktop hill graphic */}
          <path d="M22 60 Q42 44 64 56 T98 52 L98 67 L22 67 Z" fill="#ffffff" opacity="0.45" />
          <circle cx="82" cy="36" r="6" fill="#ffe066" opacity="0.9" />
          {/* Webcam dot & power LED */}
          <circle cx="60" cy="18" r="2.2" fill={OUTLINE} />
          <circle cx="60" cy="73" r="3" fill={p.dot} stroke={OUTLINE} strokeWidth="1.5" />
          {/* Screen diagonal sheen */}
          <path d="M28 24 L46 24 L30 64 L22 64 Z" fill="#ffffff" opacity="0.32" />
        </svg>
      );
    }

    case 'speaker': {
      const p = SPEAKER_PALETTES[v % 4];
      if (!p.twin) {
        // Retro single cube desk speaker variant
        return (
          <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
            <ellipse cx="60" cy="105" rx="36" ry="6" fill="rgba(22,52,92,0.18)" />
            <rect x="24" y="26" width="72" height="74" rx="16" fill={p.shade} stroke={OUTLINE} strokeWidth="4.5" />
            <rect x="24" y="20" width="72" height="70" rx="16" fill={p.body} stroke={OUTLINE} strokeWidth="4.5" />
            {/* Sound waves */}
            <path d="M102 42 Q110 55 102 68" fill="none" stroke="#ff922b" strokeWidth="4" strokeLinecap="round" />
            <path d="M18 42 Q10 55 18 68" fill="none" stroke="#ff922b" strokeWidth="4" strokeLinecap="round" />
            {/* Big Woofer */}
            <circle cx="60" cy="60" r="24" fill={p.ring} stroke={OUTLINE} strokeWidth="3.5" />
            <circle cx="60" cy="60" r="18" fill={p.cone} stroke={OUTLINE} strokeWidth="3" />
            <circle cx="60" cy="60" r="7" fill="#ffd43b" opacity="0.9" />
            {/* Small Tweeter */}
            <circle cx="60" cy="31" r="6" fill={p.ring} stroke={OUTLINE} strokeWidth="2.5" />
            <circle cx="60" cy="31" r="2.8" fill={p.cone} />
            <ellipse cx="38" cy="33" rx="4" ry="8" transform="rotate(20 38 33)" fill="#ffffff" opacity="0.45" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="37" cy="103" rx="22" ry="5" fill="rgba(22,52,92,0.18)" />
          <ellipse cx="83" cy="103" rx="22" ry="5" fill="rgba(22,52,92,0.18)" />
          {/* Wire linking pair */}
          <path d="M52 88 Q60 100 68 88" fill="none" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
          {/* Sound waves */}
          <path d="M10 42 Q3 55 10 68" fill="none" stroke="#ff922b" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M110 42 Q117 55 110 68" fill="none" stroke="#ff922b" strokeWidth="3.8" strokeLinecap="round" />
          {[16, 62].map((x) => (
            <g key={x}>
              <rect x={x} y="24" width="42" height="75" rx="13" fill={p.shade} stroke={OUTLINE} strokeWidth="4.2" />
              <rect x={x} y="19" width="42" height="70" rx="13" fill={p.body} stroke={OUTLINE} strokeWidth="4.2" />
              {/* Tweeter */}
              <circle cx={x + 21} cy="38" r="8" fill={p.ring} stroke={OUTLINE} strokeWidth="2.8" />
              <circle cx={x + 21} cy="38" r="4" fill={p.cone} />
              {/* Main Woofer */}
              <circle cx={x + 21} cy="66" r="15" fill={p.ring} stroke={OUTLINE} strokeWidth="3" />
              <circle cx={x + 21} cy="66" r="10.5" fill={p.cone} stroke={OUTLINE} strokeWidth="2" />
              <circle cx={x + 21} cy="66" r="4" fill="#e2e8f0" opacity="0.6" />
              <line x1={x + 8} y1="25" x2={x + 24} y2="25" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
            </g>
          ))}
        </svg>
      );
    }

    case 'laptop': {
      const p = LAPTOP_PALETTES[v % 4];
      const gradId = `lapGrad_${v}`;
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={p.screen1} />
              <stop offset="100%" stopColor={p.screen2} />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="102" rx="48" ry="6" fill="rgba(22,52,92,0.18)" />
          {/* Screen lid */}
          <rect x="20" y="18" width="80" height="54" rx="10" fill={p.shade} stroke={OUTLINE} strokeWidth="4.2" />
          <rect x="20" y="15" width="80" height="52" rx="10" fill={p.body} stroke={OUTLINE} strokeWidth="4.2" />
          <rect x="27" y="22" width="66" height="38" rx="5" fill={`url(#${gradId})`} stroke={OUTLINE} strokeWidth="2.8" />
          {/* Screen wallpaper */}
          <circle cx="77" cy="34" r="5" fill="#ffe066" />
          <path d="M29 52 Q48 39 68 50 T91 46 L91 58 L29 58 Z" fill="#ffffff" opacity="0.5" />
          <path d="M32 23 L48 23 L34 56 L28 56 Z" fill="#ffffff" opacity="0.3" />
          {/* Angled keyboard deck */}
          <polygon points="20,68 100,68 112,92 8,92" fill={p.deck} stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
          {/* Base thickness lip */}
          <rect x="8" y="88" width="104" height="10" rx="5" fill={p.shade} stroke={OUTLINE} strokeWidth="4" />
          {/* Key rows on tilted deck */}
          <line x1="25" y1="74" x2="95" y2="74" stroke={p.keys} strokeWidth="4" strokeLinecap="round" strokeDasharray="7 4" />
          <line x1="21" y1="81" x2="99" y2="81" stroke={p.keys} strokeWidth="4" strokeLinecap="round" strokeDasharray="8 4" />
          {/* Trackpad */}
          <rect x="49" y="84.5" width="22" height="5" rx="2" fill={p.body} stroke={OUTLINE} strokeWidth="1.5" />
        </svg>
      );
    }

    // =========================================================================
    // DISTRACTORS: FRUITS
    // =========================================================================
    case 'apple':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="28" ry="6" fill="rgba(22,52,92,0.16)" />
          <path d="M60 32 C60 16, 66 12, 70 12" fill="none" stroke="#6c4529" strokeWidth="6" strokeLinecap="round" />
          <path d="M62 24 C74 12, 92 14, 90 28 C82 32, 69 30, 62 24 Z" fill="#52c447" stroke={OUTLINE} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M60 36 C44 26, 20 34, 22 64 C24 90, 44 104, 56 100 C59 99, 61 99, 64 100 C76 104, 96 90, 98 64 C100 34, 76 26, 60 36 Z" fill={v % 2 === 0 ? '#ff4d5a' : '#ff6b4a'} stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <ellipse cx="40" cy="54" rx="7" ry="13" transform="rotate(20 40 54)" fill="#ffffff" opacity="0.55" />
          <circle cx="48" cy="40" r="3" fill="#ffffff" opacity="0.5" />
        </svg>
      );

    case 'orange':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="106" rx="30" ry="6" fill="rgba(22,52,92,0.16)" />
          <path d="M60 28 C58 18, 62 12, 68 12" fill="none" stroke="#6c4529" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M61 24 C73 12, 90 15, 88 28 C78 32, 66 29, 61 24 Z" fill="#4ec946" stroke={OUTLINE} strokeWidth="3.8" />
          <circle cx="60" cy="64" r="37" fill="#ff9f1c" stroke={OUTLINE} strokeWidth="4.5" />
          <circle cx="60" cy="64" r="31" fill="none" stroke="#ffd166" strokeWidth="2.5" opacity="0.45" />
          <ellipse cx="44" cy="49" rx="8" ry="12" transform="rotate(30 44 49)" fill="#ffffff" opacity="0.5" />
          <circle cx="76" cy="72" r="2.2" fill="#e8590c" opacity="0.45" />
          <circle cx="72" cy="82" r="2" fill="#e8590c" opacity="0.45" />
          <circle cx="83" cy="64" r="1.8" fill="#e8590c" opacity="0.45" />
        </svg>
      );

    case 'banana':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="32" ry="6" fill="rgba(22,52,92,0.15)" />
          <path d="M24 72 C24 94, 58 104, 88 76 C100 64, 98 34, 90 22 C86 18, 78 20, 76 26 C78 46, 62 72, 32 68 C26 67, 24 69, 24 72 Z" fill="#ffe047" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M36 80 C60 92, 86 74, 88 38" fill="none" stroke="#f59f00" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
          <path d="M84 22 L89 14" stroke="#6c4529" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="68" cy="78" rx="14" ry="4" transform="rotate(-32 68 78)" fill="#ffffff" opacity="0.55" />
        </svg>
      );

    case 'watermelon':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="103" rx="36" ry="6" fill="rgba(22,52,92,0.16)" />
          <path d="M16 46 A44 44 0 0 0 104 46 Z" fill="#2f9e44" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M23 46 A37 37 0 0 0 97 46 Z" fill="#e9fac8" />
          <path d="M28 46 A32 32 0 0 0 92 46 Z" fill="#ff5470" stroke={OUTLINE} strokeWidth="2.5" />
          <circle cx="44" cy="58" r="3" fill={OUTLINE} />
          <circle cx="60" cy="65" r="3" fill={OUTLINE} />
          <circle cx="76" cy="58" r="3" fill={OUTLINE} />
          <circle cx="52" cy="51" r="2.6" fill={OUTLINE} />
          <circle cx="68" cy="51" r="2.6" fill={OUTLINE} />
        </svg>
      );

    case 'strawberry':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="107" rx="22" ry="5" fill="rgba(22,52,92,0.16)" />
          <path d="M60 30 C32 26, 22 48, 32 76 C39 94, 52 104, 60 104 C68 104, 81 94, 88 76 C98 48, 88 26, 60 30 Z" fill="#ff4769" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M60 28 L42 18 L48 32 L32 34 L46 42 L60 34 L74 42 L88 34 L72 32 L78 18 Z" fill="#40c057" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="44" cy="54" rx="2.6" ry="4" fill="#ffe066" />
          <ellipse cx="60" cy="50" rx="2.6" ry="4" fill="#ffe066" />
          <ellipse cx="76" cy="54" rx="2.6" ry="4" fill="#ffe066" />
          <ellipse cx="52" cy="70" rx="2.6" ry="4" fill="#ffe066" />
          <ellipse cx="68" cy="70" rx="2.6" ry="4" fill="#ffe066" />
          <ellipse cx="60" cy="86" rx="2.6" ry="4" fill="#ffe066" />
        </svg>
      );

    case 'grapes':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="108" rx="22" ry="5" fill="rgba(22,52,92,0.16)" />
          <path d="M60 24 C60 14, 68 10, 74 12" fill="none" stroke="#6c4529" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M60 24 C46 14, 34 22, 42 32 C50 32, 56 29, 60 24 Z" fill="#51cf66" stroke={OUTLINE} strokeWidth="3.5" />
          {[
            [42, 44], [60, 44], [78, 44],
            [48, 62], [66, 62],
            [52, 78], [68, 78],
            [60, 94],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="14" fill="#9775fa" stroke={OUTLINE} strokeWidth="4" />
              <circle cx={cx - 4} cy={cy - 4} r="3.5" fill="#e5dbff" opacity="0.85" />
            </g>
          ))}
        </svg>
      );

    // =========================================================================
    // DISTRACTORS: ANIMALS (INCLUDING UNMISTAKABLE FURRY REAL MOUSE!)
    // =========================================================================
    case 'real_mouse':
      // Expressive cute furry gray REAL mouse (whiskers, round pink ears, curly tail, cheese nibble feel)
      // Specifically designed so preschoolers clearly distinguish it from the computer mouse!
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="58" cy="104" rx="34" ry="6" fill="rgba(22,52,92,0.18)" />
          {/* Long pink curly tail */}
          <path
            d="M84 86 C106 86, 112 64, 100 54 C92 48, 104 34, 112 40"
            fill="none"
            stroke="#ff9ebb"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M84 86 C106 86, 112 64, 100 54 C92 48, 104 34, 112 40"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.45"
          />
          {/* Big round furry ears */}
          <circle cx="38" cy="34" r="17" fill="#9aa5b4" stroke={OUTLINE} strokeWidth="4.2" />
          <circle cx="38" cy="34" r="10.5" fill="#ffa8c5" />
          <circle cx="72" cy="32" r="17" fill="#9aa5b4" stroke={OUTLINE} strokeWidth="4.2" />
          <circle cx="72" cy="32" r="10.5" fill="#ffa8c5" />
          {/* Chubby sitting body */}
          <ellipse cx="62" cy="78" rx="30" ry="25" fill="#a7b2c2" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="56" cy="84" rx="16" ry="13" fill="#e5eaf0" />
          {/* Cute animal head & snout */}
          <path d="M22 66 C26 42, 46 34, 66 36 C82 38, 88 54, 82 70 C74 82, 36 82, 22 66 Z" fill="#b4becb" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
          {/* Whiskers */}
          <line x1="25" y1="62" x2="8" y2="57" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="25" y1="67" x2="7" y2="68" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="26" y1="72" x2="10" y2="78" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
          {/* Shiny black eyes */}
          <circle cx="44" cy="54" r="5" fill={OUTLINE} />
          <circle cx="45.5" cy="52.5" r="1.8" fill="#ffffff" />
          <circle cx="66" cy="54" r="5" fill={OUTLINE} />
          <circle cx="67.5" cy="52.5" r="1.8" fill="#ffffff" />
          {/* Cute pink animal nose */}
          <ellipse cx="22" cy="65" rx="6.5" ry="5.5" fill="#ff75a0" stroke={OUTLINE} strokeWidth="3" />
          <circle cx="20.5" cy="63.5" r="1.6" fill="#ffffff" />
          {/* Rosy cheek */}
          <ellipse cx="48" cy="65" rx="5.5" ry="3.2" fill="#ff9ebb" opacity="0.7" />
          {/* Little pink paws */}
          <ellipse cx="46" cy="99" rx="9" ry="5" fill="#ffa8c5" stroke={OUTLINE} strokeWidth="3" />
          <ellipse cx="70" cy="99" rx="9" ry="5" fill="#ffa8c5" stroke={OUTLINE} strokeWidth="3" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="104" rx="30" ry="6" fill="rgba(22,52,92,0.16)" />
          {/* Pointy cat ears */}
          <path d="M26 52 L22 18 L50 36 Z" fill="#ffb347" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M30 46 L27 27 L44 38 Z" fill="#ff9ebb" />
          <path d="M94 52 L98 18 L70 36 Z" fill="#ffb347" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M90 46 L93 27 L76 38 Z" fill="#ff9ebb" />
          {/* Round cat face */}
          <ellipse cx="60" cy="68" rx="38" ry="32" fill="#ffba5a" stroke={OUTLINE} strokeWidth="4.5" />
          {/* Stripes */}
          <path d="M52 38 L52 46 M60 36 L60 48 M68 38 L68 46" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
          {/* Eyes & nose */}
          <circle cx="45" cy="64" r="5.5" fill={OUTLINE} />
          <circle cx="47" cy="62" r="2" fill="#fff" />
          <circle cx="75" cy="64" r="5.5" fill={OUTLINE} />
          <circle cx="77" cy="62" r="2" fill="#fff" />
          <path d="M55 72 L65 72 L60 79 Z" fill="#ff75a0" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M52 82 Q60 88 68 82" fill="none" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
          {/* Whiskers */}
          <path d="M26 70 L10 66 M26 76 L10 78 M94 70 L110 66 M94 76 L110 78" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'dog':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="32" ry="6" fill="rgba(22,52,92,0.16)" />
          {/* Floppy ears */}
          <ellipse cx="22" cy="64" rx="13" ry="26" transform="rotate(16 22 64)" fill="#8c583a" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="98" cy="64" rx="13" ry="26" transform="rotate(-16 98 64)" fill="#8c583a" stroke={OUTLINE} strokeWidth="4.2" />
          {/* Head */}
          <ellipse cx="60" cy="64" rx="36" ry="34" fill="#d9a066" stroke={OUTLINE} strokeWidth="4.5" />
          {/* Cream muzzle */}
          <ellipse cx="60" cy="78" rx="22" ry="15" fill="#fff3e0" />
          <circle cx="44" cy="56" r="5.5" fill={OUTLINE} />
          <circle cx="46" cy="54" r="2" fill="#fff" />
          <circle cx="76" cy="56" r="5.5" fill={OUTLINE} />
          <circle cx="78" cy="54" r="2" fill="#fff" />
          <ellipse cx="60" cy="70" rx="8" ry="6" fill={OUTLINE} />
          {/* Happy tongue */}
          <path d="M55 83 Q60 95 65 83" fill="#ff6b8b" stroke={OUTLINE} strokeWidth="2.8" />
        </svg>
      );

    case 'rabbit':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="106" rx="26" ry="5" fill="rgba(22,52,92,0.16)" />
          {/* Long bunny ears */}
          <ellipse cx="44" cy="30" rx="11" ry="24" transform="rotate(-10 44 30)" fill="#ffffff" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="44" cy="32" rx="5.5" ry="15" transform="rotate(-10 44 32)" fill="#ffb3c6" />
          <ellipse cx="76" cy="30" rx="11" ry="24" transform="rotate(10 76 30)" fill="#ffffff" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="76" cy="32" rx="5.5" ry="15" transform="rotate(10 76 32)" fill="#ffb3c6" />
          {/* Head */}
          <ellipse cx="60" cy="74" rx="34" ry="28" fill="#ffffff" stroke={OUTLINE} strokeWidth="4.5" />
          <circle cx="46" cy="68" r="5" fill={OUTLINE} />
          <circle cx="74" cy="68" r="5" fill={OUTLINE} />
          <ellipse cx="38" cy="77" rx="6" ry="3.5" fill="#ffb3c6" opacity="0.8" />
          <ellipse cx="82" cy="77" rx="6" ry="3.5" fill="#ffb3c6" opacity="0.8" />
          <ellipse cx="60" cy="76" rx="5" ry="3.8" fill="#ff75a0" stroke={OUTLINE} strokeWidth="2.4" />
          <path d="M55 84 L60 88 L65 84" fill="none" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'elephant':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="30" ry="5" fill="rgba(22,52,92,0.16)" />
          {/* Big floppy ears */}
          <ellipse cx="26" cy="56" rx="18" ry="24" fill="#90a4c4" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="26" cy="56" rx="10" ry="15" fill="#fbcfe8" />
          <ellipse cx="94" cy="56" rx="18" ry="24" fill="#90a4c4" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="94" cy="56" rx="10" ry="15" fill="#fbcfe8" />
          {/* Head */}
          <circle cx="60" cy="56" r="30" fill="#a8bcdb" stroke={OUTLINE} strokeWidth="4.5" />
          {/* Trunk */}
          <path d="M50 66 C48 92, 62 104, 72 96 C78 91, 70 84, 65 86 C64 80, 70 68, 70 64" fill="#a8bcdb" stroke={OUTLINE} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="48" cy="50" r="4.8" fill={OUTLINE} />
          <circle cx="72" cy="50" r="4.8" fill={OUTLINE} />
        </svg>
      );

    case 'duck':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="32" ry="6" fill="rgba(22,52,92,0.16)" />
          {/* Duck body */}
          <ellipse cx="62" cy="76" rx="34" ry="24" fill="#ffe047" stroke={OUTLINE} strokeWidth="4.5" />
          {/* Wing */}
          <path d="M54 70 C74 62, 86 78, 66 86 C56 88, 48 78, 54 70 Z" fill="#ffd43b" stroke={OUTLINE} strokeWidth="3.5" />
          {/* Head */}
          <circle cx="44" cy="42" r="22" fill="#ffe047" stroke={OUTLINE} strokeWidth="4.5" />
          {/* Beak */}
          <ellipse cx="22" cy="46" rx="12" ry="7" fill="#ff922b" stroke={OUTLINE} strokeWidth="3.8" />
          {/* Eye */}
          <circle cx="38" cy="37" r="4.6" fill={OUTLINE} />
          <circle cx="39.5" cy="35.5" r="1.7" fill="#fff" />
        </svg>
      );

    // =========================================================================
    // DISTRACTORS: TOYS
    // =========================================================================
    case 'car':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="96" rx="44" ry="6" fill="rgba(22,52,92,0.18)" />
          <path d="M26 56 L38 30 L78 30 L92 56 Z" fill="#74c0fc" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M35 54 L43 36 L74 36 L83 54 Z" fill="#d0ebff" stroke={OUTLINE} strokeWidth="2.8" />
          <rect x="12" y="54" width="96" height="30" rx="12" fill={v % 2 === 0 ? '#ff595e' : '#ff922b'} stroke={OUTLINE} strokeWidth="4.5" />
          <circle cx="101" cy="67" r="5" fill="#ffe066" stroke={OUTLINE} strokeWidth="2.5" />
          <circle cx="34" cy="84" r="13" fill="#334155" stroke={OUTLINE} strokeWidth="4" />
          <circle cx="34" cy="84" r="5.5" fill="#e2e8f0" />
          <circle cx="86" cy="84" r="13" fill="#334155" stroke={OUTLINE} strokeWidth="4" />
          <circle cx="86" cy="84" r="5.5" fill="#e2e8f0" />
        </svg>
      );

    case 'ball':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="28" ry="6" fill="rgba(22,52,92,0.18)" />
          <circle cx="60" cy="60" r="39" fill="#ffffff" stroke={OUTLINE} strokeWidth="4.5" />
          {/* Colorful beach ball stripes */}
          <path d="M60 21 A39 39 0 0 1 99 60 L60 60 Z" fill="#ff6b6b" stroke={OUTLINE} strokeWidth="3.5" />
          <path d="M60 99 A39 39 0 0 1 21 60 L60 60 Z" fill="#4ec5ff" stroke={OUTLINE} strokeWidth="3.5" />
          <path d="M21 60 A39 39 0 0 1 60 21 L60 60 Z" fill="#ffe066" stroke={OUTLINE} strokeWidth="3.5" />
          <path d="M99 60 A39 39 0 0 1 60 99 L60 60 Z" fill="#51cf66" stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="60" cy="60" r="10" fill="#ffffff" stroke={OUTLINE} strokeWidth="3.8" />
          <ellipse cx="44" cy="40" rx="8" ry="5" transform="rotate(-35 44 40)" fill="#ffffff" opacity="0.65" />
        </svg>
      );

    case 'teddy':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="107" rx="28" ry="5" fill="rgba(22,52,92,0.16)" />
          <circle cx="34" cy="28" r="13" fill="#c28550" stroke={OUTLINE} strokeWidth="4" />
          <circle cx="34" cy="28" r="6.5" fill="#f3d5b5" />
          <circle cx="86" cy="28" r="13" fill="#c28550" stroke={OUTLINE} strokeWidth="4" />
          <circle cx="86" cy="28" r="6.5" fill="#f3d5b5" />
          <ellipse cx="60" cy="84" rx="26" ry="22" fill="#c28550" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="60" cy="85" rx="14" ry="12" fill="#f3d5b5" />
          <circle cx="60" cy="48" r="26" fill="#c28550" stroke={OUTLINE} strokeWidth="4.2" />
          <ellipse cx="60" cy="54" rx="12" ry="9" fill="#f3d5b5" />
          <circle cx="49" cy="42" r="4.5" fill={OUTLINE} />
          <circle cx="71" cy="42" r="4.5" fill={OUTLINE} />
          <ellipse cx="60" cy="51" rx="5" ry="3.8" fill={OUTLINE} />
          <path d="M55 57 Q60 61 65 57" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Little bow tie */}
          <path d="M48 68 L60 72 L48 76 Z M72 68 L60 72 L72 76 Z" fill="#ff5c8a" stroke={OUTLINE} strokeWidth="2" />
        </svg>
      );

    case 'train':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="100" rx="44" ry="6" fill="rgba(22,52,92,0.18)" />
          {/* Steam puffs */}
          <circle cx="84" cy="20" r="8" fill="#ffffff" stroke="#b7d7f0" strokeWidth="2.5" />
          <circle cx="96" cy="14" r="6" fill="#ffffff" stroke="#b7d7f0" strokeWidth="2.5" />
          {/* Chimney */}
          <rect x="74" y="28" width="14" height="22" rx="3" fill="#ff6b6b" stroke={OUTLINE} strokeWidth="4" />
          {/* Cab */}
          <rect x="18" y="26" width="38" height="58" rx="8" fill="#4ec5ff" stroke={OUTLINE} strokeWidth="4.2" />
          <rect x="26" y="34" width="22" height="18" rx="4" fill="#fff3bf" stroke={OUTLINE} strokeWidth="3" />
          {/* Boiler */}
          <rect x="52" y="46" width="46" height="38" rx="8" fill="#ffe066" stroke={OUTLINE} strokeWidth="4.2" />
          <polygon points="98,64 110,84 98,84" fill="#ff6b6b" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="34" cy="86" r="11" fill="#334155" stroke={OUTLINE} strokeWidth="3.8" />
          <circle cx="66" cy="88" r="9" fill="#334155" stroke={OUTLINE} strokeWidth="3.8" />
          <circle cx="88" cy="88" r="9" fill="#334155" stroke={OUTLINE} strokeWidth="3.8" />
        </svg>
      );

    case 'kite':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          {/* Flowing string & bows */}
          <path d="M60 82 Q72 96 58 106 T66 116" fill="none" stroke={OUTLINE} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M56 96 L68 92 L68 100 Z" fill="#ff6b6b" />
          {/* Diamond kite */}
          <polygon points="60,12 96,48 60,84 24,48" fill="#ffffff" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <polygon points="60,12 96,48 60,48" fill="#ff6b6b" stroke={OUTLINE} strokeWidth="2.5" />
          <polygon points="60,12 24,48 60,48" fill="#ffe066" stroke={OUTLINE} strokeWidth="2.5" />
          <polygon points="60,84 24,48 60,48" fill="#4ec5ff" stroke={OUTLINE} strokeWidth="2.5" />
          <polygon points="60,84 96,48 60,48" fill="#51cf66" stroke={OUTLINE} strokeWidth="2.5" />
          <line x1="60" y1="12" x2="60" y2="84" stroke={OUTLINE} strokeWidth="3" />
          <line x1="24" y1="48" x2="96" y2="48" stroke={OUTLINE} strokeWidth="3" />
        </svg>
      );

    // =========================================================================
    // DISTRACTORS: EVERYDAY ITEMS
    // =========================================================================
    case 'shoe':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="96" rx="44" ry="6" fill="rgba(22,52,92,0.16)" />
          <path d="M20 42 L48 36 L60 54 C74 58, 96 60, 102 76 L102 86 L18 86 Z" fill={v % 2 === 0 ? '#4ec5ff' : '#ff8cc6'} stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <rect x="16" y="78" width="88" height="12" rx="6" fill="#ffffff" stroke={OUTLINE} strokeWidth="4" />
          <path d="M56 50 L68 46 M62 56 L74 52" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );

    case 'hat':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="96" rx="46" ry="6" fill="rgba(22,52,92,0.16)" />
          <path d="M24 72 C24 38, 96 38, 96 72 Z" fill="#ffd43b" stroke={OUTLINE} strokeWidth="4.5" />
          <path d="M24 62 Q60 72 96 62 L96 72 Q60 80 24 72 Z" fill="#ff6b6b" stroke={OUTLINE} strokeWidth="3" />
          <ellipse cx="60" cy="78" rx="48" ry="13" fill="#ffe066" stroke={OUTLINE} strokeWidth="4.5" />
        </svg>
      );

    case 'backpack':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="105" rx="34" ry="6" fill="rgba(22,52,92,0.18)" />
          <path d="M46 26 C46 12, 74 12, 74 26" fill="none" stroke={OUTLINE} strokeWidth="6" strokeLinecap="round" />
          <rect x="26" y="26" width="68" height="72" rx="22" fill="#ff7849" stroke={OUTLINE} strokeWidth="4.5" />
          <rect x="36" y="58" width="48" height="32" rx="10" fill="#ffd43b" stroke={OUTLINE} strokeWidth="3.8" />
          <line x1="42" y1="68" x2="78" y2="68" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
          <circle cx="60" cy="44" r="6" fill="#4ec5ff" stroke={OUTLINE} strokeWidth="2.8" />
        </svg>
      );

    case 'umbrella':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M60 54 L60 94 C60 104, 46 104, 46 94" fill="none" stroke="#8c583a" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M14 60 C14 26, 106 26, 106 60 Q92 50 78 60 Q60 50 42 60 Q28 50 14 60 Z" fill="#ff6b9d" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M60 28 C44 36, 40 50, 42 60 Q60 50 78 60 C80 50, 76 36, 60 28 Z" fill="#ffe066" stroke={OUTLINE} strokeWidth="3" />
          <circle cx="60" cy="22" r="4.5" fill={OUTLINE} />
        </svg>
      );

    case 'spoon':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <g transform="rotate(35 60 60)">
            <rect x="53" y="52" width="14" height="58" rx="7" fill="#cbd5e1" stroke={OUTLINE} strokeWidth="4.2" />
            <ellipse cx="60" cy="34" rx="20" ry="26" fill="#e2e8f0" stroke={OUTLINE} strokeWidth="4.5" />
            <ellipse cx="56" cy="32" rx="10" ry="15" fill="#ffffff" opacity="0.7" />
          </g>
        </svg>
      );

    default:
      return null;
  }
});

GameArtwork.displayName = 'GameArtwork';

/** Friendly animal/star icon badge for classmates in the student lobby */
const FRIEND_COLORS = [
  '#4ec5ff',
  '#ff8cc6',
  '#ffd43b',
  '#5ce679',
  '#ff9e4f',
  '#a78bfa',
  '#38bdf8',
  '#fb7185',
];

const FRIEND_ITEMS: GameItemKey[] = [
  'cat',
  'rabbit',
  'duck',
  'dog',
  'elephant',
  'teddy',
  'kite',
  'ball',
];

const CuteAnimalAvatar: React.FC<{ iconKey: CuteAnimalIconKey; variant?: number }> = React.memo(
  ({ iconKey, variant = 0 }) => {
    switch (iconKey) {
      case 'rabbit':
      case 'cat':
      case 'dog':
      case 'duck':
      case 'elephant':
      case 'teddy':
        return <GameArtwork itemKey={iconKey} variant={variant} />;

      case 'panda':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="30" cy="30" r="15" fill="#334155" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="90" cy="30" r="15" fill="#334155" stroke={OUTLINE} strokeWidth="4" />
            <ellipse cx="60" cy="66" rx="40" ry="35" fill="#ffffff" stroke={OUTLINE} strokeWidth="4.5" />
            <ellipse cx="42" cy="60" rx="11" ry="13" transform="rotate(-14 42 60)" fill="#334155" />
            <ellipse cx="78" cy="60" rx="11" ry="13" transform="rotate(14 78 60)" fill="#334155" />
            <circle cx="44" cy="58" r="4" fill="#ffffff" />
            <circle cx="76" cy="58" r="4" fill="#ffffff" />
            <circle cx="45" cy="58" r="2" fill={OUTLINE} />
            <circle cx="75" cy="58" r="2" fill={OUTLINE} />
            <ellipse cx="60" cy="73" rx="6.5" ry="5" fill="#334155" />
            <path d="M52 82 Q60 88 68 82" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="32" cy="76" rx="6" ry="3.5" fill="#ffb3c6" opacity="0.8" />
            <ellipse cx="88" cy="76" rx="6" ry="3.5" fill="#ffb3c6" opacity="0.8" />
          </svg>
        );

      case 'fox':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M22 54 L18 16 L50 38 Z" fill="#f97316" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
            <path d="M26 48 L24 27 L43 40 Z" fill="#fff7ed" />
            <path d="M98 54 L102 16 L70 38 Z" fill="#f97316" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
            <path d="M94 48 L96 27 L77 40 Z" fill="#fff7ed" />
            <path d="M18 64 C22 36, 44 30, 60 30 C76 30, 98 36, 102 64 C102 82, 78 96, 60 100 C42 96, 18 82, 18 64 Z" fill="#fb923c" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M19 66 C34 62, 48 70, 60 98 C72 70, 86 62, 101 66 C98 84, 76 96, 60 100 C44 96, 22 84, 19 66 Z" fill="#fff7ed" />
            <circle cx="44" cy="58" r="5" fill={OUTLINE} />
            <circle cx="46" cy="56" r="1.8" fill="#ffffff" />
            <circle cx="76" cy="58" r="5" fill={OUTLINE} />
            <circle cx="78" cy="56" r="1.8" fill="#ffffff" />
            <ellipse cx="60" cy="88" rx="7" ry="5.5" fill={OUTLINE} />
          </svg>
        );

      case 'monkey':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="20" cy="60" r="15" fill="#9a5d35" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="20" cy="60" r="8" fill="#fde6c4" />
            <circle cx="100" cy="60" r="15" fill="#9a5d35" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="100" cy="60" r="8" fill="#fde6c4" />
            <circle cx="60" cy="62" r="36" fill="#a86438" stroke={OUTLINE} strokeWidth="4.5" />
            <path d="M60 46 C44 36, 32 48, 36 66 C30 82, 44 96, 60 96 C76 96, 90 82, 84 66 C88 48, 76 36, 60 46 Z" fill="#fde6c4" />
            <circle cx="47" cy="60" r="5" fill={OUTLINE} />
            <circle cx="49" cy="58" r="1.8" fill="#ffffff" />
            <circle cx="73" cy="60" r="5" fill={OUTLINE} />
            <circle cx="75" cy="58" r="1.8" fill="#ffffff" />
            <circle cx="56" cy="72" r="2.2" fill={OUTLINE} />
            <circle cx="64" cy="72" r="2.2" fill={OUTLINE} />
            <path d="M46 80 Q60 92 74 80" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M56 26 Q62 18 68 27" fill="none" stroke="#9a5d35" strokeWidth="5" strokeLinecap="round" />
          </svg>
        );

      case 'pig':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M26 48 L22 20 L48 34 Z" fill="#f472b6" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
            <path d="M94 48 L98 20 L72 34 Z" fill="#f472b6" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
            <ellipse cx="60" cy="66" rx="40" ry="34" fill="#fbcfe8" stroke={OUTLINE} strokeWidth="4.5" />
            <circle cx="42" cy="58" r="5" fill={OUTLINE} />
            <circle cx="44" cy="56" r="1.8" fill="#ffffff" />
            <circle cx="78" cy="58" r="5" fill={OUTLINE} />
            <circle cx="80" cy="56" r="1.8" fill="#ffffff" />
            <ellipse cx="60" cy="76" rx="17" ry="12" fill="#f472b6" stroke={OUTLINE} strokeWidth="3.8" />
            <ellipse cx="53" cy="76" rx="3.4" ry="5" fill={OUTLINE} />
            <ellipse cx="67" cy="76" rx="3.4" ry="5" fill={OUTLINE} />
            <ellipse cx="32" cy="74" rx="6" ry="3.5" fill="#fb7185" opacity="0.55" />
            <ellipse cx="88" cy="74" rx="6" ry="3.5" fill="#fb7185" opacity="0.55" />
          </svg>
        );

      case 'tiger':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="28" cy="34" r="14" fill="#f59e0b" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="28" cy="34" r="7" fill="#fef3c7" />
            <circle cx="92" cy="34" r="14" fill="#f59e0b" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="92" cy="34" r="7" fill="#fef3c7" />
            <ellipse cx="60" cy="66" rx="39" ry="34" fill="#fbbf24" stroke={OUTLINE} strokeWidth="4.5" />
            <path d="M54 34 L60 44 L66 34" fill="#334155" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M23 58 L35 61 M22 68 L34 69 M97 58 L85 61 M98 68 L86 69" stroke={OUTLINE} strokeWidth="4.2" strokeLinecap="round" />
            <ellipse cx="60" cy="78" rx="18" ry="13" fill="#fffbeb" />
            <circle cx="44" cy="58" r="5.2" fill={OUTLINE} />
            <circle cx="46" cy="56" r="1.8" fill="#ffffff" />
            <circle cx="76" cy="58" r="5.2" fill={OUTLINE} />
            <circle cx="78" cy="56" r="1.8" fill="#ffffff" />
            <path d="M54 71 L66 71 L60 78 Z" fill="#f97316" stroke={OUTLINE} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M52 83 Q60 89 68 83" fill="none" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
          </svg>
        );

      case 'lion':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="60" cy="60" r="46" fill="#d97706" stroke={OUTLINE} strokeWidth="4.5" strokeDasharray="10 6" strokeLinejoin="round" />
            <circle cx="60" cy="60" r="42" fill="#d97706" />
            <circle cx="34" cy="34" r="11" fill="#f59e0b" stroke={OUTLINE} strokeWidth="3.5" />
            <circle cx="86" cy="34" r="11" fill="#f59e0b" stroke={OUTLINE} strokeWidth="3.5" />
            <circle cx="60" cy="62" r="30" fill="#fde047" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="48" cy="58" r="4.8" fill={OUTLINE} />
            <circle cx="50" cy="56" r="1.7" fill="#ffffff" />
            <circle cx="72" cy="58" r="4.8" fill={OUTLINE} />
            <circle cx="74" cy="56" r="1.7" fill="#ffffff" />
            <ellipse cx="60" cy="70" rx="7" ry="5" fill="#7c2d12" stroke={OUTLINE} strokeWidth="2.2" />
            <path d="M52 77 Q60 83 68 77" fill="none" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
          </svg>
        );

      case 'frog':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="36" cy="36" r="16" fill="#4ade80" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="84" cy="36" r="16" fill="#4ade80" stroke={OUTLINE} strokeWidth="4.2" />
            <ellipse cx="60" cy="70" rx="42" ry="30" fill="#4ade80" stroke={OUTLINE} strokeWidth="4.5" />
            <ellipse cx="60" cy="80" rx="28" ry="15" fill="#bbf7d0" />
            <circle cx="36" cy="36" r="8.5" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.5" />
            <circle cx="84" cy="36" r="8.5" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.5" />
            <circle cx="37" cy="36" r="4.2" fill={OUTLINE} />
            <circle cx="83" cy="36" r="4.2" fill={OUTLINE} />
            <ellipse cx="32" cy="70" rx="7" ry="4" fill="#fb7185" opacity="0.65" />
            <ellipse cx="88" cy="70" rx="7" ry="4" fill="#fb7185" opacity="0.65" />
            <path d="M40 72 Q60 88 80 72" fill="none" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
          </svg>
        );

      case 'penguin':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <ellipse cx="60" cy="64" rx="38" ry="40" fill="#1e293b" stroke={OUTLINE} strokeWidth="4.5" />
            <ellipse cx="44" cy="58" rx="18" ry="22" fill="#ffffff" />
            <ellipse cx="76" cy="58" rx="18" ry="22" fill="#ffffff" />
            <ellipse cx="60" cy="78" rx="27" ry="22" fill="#ffffff" />
            <circle cx="44" cy="54" r="5" fill={OUTLINE} />
            <circle cx="46" cy="52" r="1.8" fill="#ffffff" />
            <circle cx="76" cy="54" r="5" fill={OUTLINE} />
            <circle cx="78" cy="52" r="1.8" fill="#ffffff" />
            <path d="M50 64 L70 64 L60 76 Z" fill="#fb923c" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="34" cy="66" rx="5.5" ry="3.2" fill="#ffb3c6" opacity="0.8" />
            <ellipse cx="86" cy="66" rx="5.5" ry="3.2" fill="#ffb3c6" opacity="0.8" />
          </svg>
        );

      case 'owl':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M22 44 L24 16 L48 34 Z" fill="#7c3aed" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
            <path d="M98 44 L96 16 L72 34 Z" fill="#7c3aed" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="60" cy="66" rx="39" ry="36" fill="#8b5cf6" stroke={OUTLINE} strokeWidth="4.5" />
            <ellipse cx="60" cy="82" rx="25" ry="18" fill="#ede9fe" />
            <circle cx="42" cy="54" r="16" fill="#ffffff" stroke={OUTLINE} strokeWidth="3.8" />
            <circle cx="78" cy="54" r="16" fill="#ffffff" stroke={OUTLINE} strokeWidth="3.8" />
            <circle cx="44" cy="54" r="7" fill={OUTLINE} />
            <circle cx="76" cy="54" r="7" fill={OUTLINE} />
            <circle cx="46" cy="51" r="2.5" fill="#ffffff" />
            <circle cx="78" cy="51" r="2.5" fill="#ffffff" />
            <path d="M53 66 L67 66 L60 77 Z" fill="#fbbf24" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
          </svg>
        );

      case 'chick':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M52 24 C50 10, 62 12, 60 24 C66 12, 74 16, 68 28" fill="#fde047" stroke={OUTLINE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="60" cy="66" rx="38" ry="36" fill="#fde047" stroke={OUTLINE} strokeWidth="4.5" />
            <circle cx="44" cy="58" r="5.2" fill={OUTLINE} />
            <circle cx="46" cy="56" r="1.8" fill="#ffffff" />
            <circle cx="76" cy="58" r="5.2" fill={OUTLINE} />
            <circle cx="78" cy="56" r="1.8" fill="#ffffff" />
            <ellipse cx="60" cy="70" rx="11" ry="7.5" fill="#fb923c" stroke={OUTLINE} strokeWidth="3.2" />
            <ellipse cx="32" cy="70" rx="6.5" ry="3.8" fill="#fb7185" opacity="0.65" />
            <ellipse cx="88" cy="70" rx="6.5" ry="3.8" fill="#fb7185" opacity="0.65" />
            <path d="M22 72 Q12 64 24 58" fill="#facc15" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
            <path d="M98 72 Q108 64 96 58" fill="#facc15" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
          </svg>
        );

      case 'sheep':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="60" cy="34" r="20" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="34" cy="48" r="20" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="86" cy="48" r="20" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="34" cy="78" r="19" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="86" cy="78" r="19" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="60" cy="88" r="18" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <ellipse cx="60" cy="64" rx="28" ry="26" fill="#475569" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="49" cy="60" r="4.5" fill="#ffffff" />
            <circle cx="71" cy="60" r="4.5" fill="#ffffff" />
            <circle cx="50" cy="60" r="2.2" fill={OUTLINE} />
            <circle cx="70" cy="60" r="2.2" fill={OUTLINE} />
            <path d="M53 74 Q60 80 67 74" fill="none" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="38" cy="46" rx="18" ry="12" fill="#f8fafc" />
            <ellipse cx="78" cy="46" rx="18" ry="12" fill="#f8fafc" />
            <ellipse cx="60" cy="42" rx="18" ry="12" fill="#f8fafc" />
          </svg>
        );

      case 'cow':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M36 30 Q26 12 44 22" fill="#fef08a" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M84 30 Q94 12 76 22" fill="#fef08a" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="22" cy="48" rx="14" ry="8" transform="rotate(-18 22 48)" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <ellipse cx="98" cy="48" rx="14" ry="8" transform="rotate(18 98 48)" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4" />
            <rect x="24" y="28" width="72" height="72" rx="30" fill="#f8fafc" stroke={OUTLINE} strokeWidth="4.5" />
            <ellipse cx="78" cy="44" rx="16" ry="12" fill="#334155" />
            <circle cx="44" cy="54" r="5" fill={OUTLINE} />
            <circle cx="76" cy="54" r="5" fill={OUTLINE} />
            <ellipse cx="60" cy="80" rx="28" ry="18" fill="#fbcfe8" stroke={OUTLINE} strokeWidth="3.8" />
            <ellipse cx="50" cy="79" rx="3.2" ry="4.5" fill={OUTLINE} />
            <ellipse cx="70" cy="79" rx="3.2" ry="4.5" fill={OUTLINE} />
          </svg>
        );

      case 'koala':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="22" cy="50" r="20" fill="#94a3b8" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="22" cy="50" r="11" fill="#e2e8f0" />
            <circle cx="98" cy="50" r="20" fill="#94a3b8" stroke={OUTLINE} strokeWidth="4.2" />
            <circle cx="98" cy="50" r="11" fill="#e2e8f0" />
            <ellipse cx="60" cy="64" rx="36" ry="33" fill="#cbd5e1" stroke={OUTLINE} strokeWidth="4.5" />
            <circle cx="44" cy="58" r="5" fill={OUTLINE} />
            <circle cx="46" cy="56" r="1.8" fill="#ffffff" />
            <circle cx="76" cy="58" r="5" fill={OUTLINE} />
            <circle cx="78" cy="56" r="1.8" fill="#ffffff" />
            <ellipse cx="60" cy="70" rx="10" ry="13" fill="#334155" stroke={OUTLINE} strokeWidth="3" />
            <ellipse cx="56" cy="65" rx="2.5" ry="3.5" fill="#94a3b8" opacity="0.7" />
          </svg>
        );

      case 'hamster':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <circle cx="30" cy="34" r="12" fill="#f59e0b" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="30" cy="34" r="6" fill="#fda4af" />
            <circle cx="90" cy="34" r="12" fill="#f59e0b" stroke={OUTLINE} strokeWidth="4" />
            <circle cx="90" cy="34" r="6" fill="#fda4af" />
            <ellipse cx="60" cy="66" rx="41" ry="34" fill="#fdba74" stroke={OUTLINE} strokeWidth="4.5" />
            <path d="M22 72 C24 52, 42 54, 60 66 C78 54, 96 52, 98 72 C98 92, 80 99, 60 99 C40 99, 22 92, 22 72 Z" fill="#fff7ed" />
            <circle cx="44" cy="56" r="5" fill={OUTLINE} />
            <circle cx="46" cy="54" r="1.8" fill="#ffffff" />
            <circle cx="76" cy="56" r="5" fill={OUTLINE} />
            <circle cx="78" cy="54" r="1.8" fill="#ffffff" />
            <ellipse cx="32" cy="73" rx="7" ry="4.5" fill="#fb7185" opacity="0.6" />
            <ellipse cx="88" cy="73" rx="7" ry="4.5" fill="#fb7185" opacity="0.6" />
            <ellipse cx="60" cy="66" rx="5" ry="3.8" fill="#fb7185" stroke={OUTLINE} strokeWidth="2.4" />
            <path d="M54 74 Q60 79 66 74" fill="none" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        );

      case 'turtle':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <ellipse cx="62" cy="74" rx="34" ry="26" fill="#10b981" stroke={OUTLINE} strokeWidth="4.5" />
            <path d="M40 72 Q62 56 84 72" fill="none" stroke="#047857" strokeWidth="3.5" />
            <path d="M62 49 L62 98" stroke="#047857" strokeWidth="3.5" />
            <ellipse cx="32" cy="94" rx="10" ry="7" fill="#6ee7b7" stroke={OUTLINE} strokeWidth="3.8" />
            <ellipse cx="88" cy="94" rx="10" ry="7" fill="#6ee7b7" stroke={OUTLINE} strokeWidth="3.8" />
            <circle cx="60" cy="46" r="24" fill="#6ee7b7" stroke={OUTLINE} strokeWidth="4.5" />
            <circle cx="50" cy="42" r="4.6" fill={OUTLINE} />
            <circle cx="51.5" cy="40.5" r="1.6" fill="#ffffff" />
            <circle cx="70" cy="42" r="4.6" fill={OUTLINE} />
            <circle cx="71.5" cy="40.5" r="1.6" fill="#ffffff" />
            <path d="M52 54 Q60 61 68 54" fill="none" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
          </svg>
        );

      case 'bee':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <ellipse cx="30" cy="40" rx="18" ry="12" transform="rotate(-24 30 40)" fill="#e0f2fe" stroke={OUTLINE} strokeWidth="3.8" />
            <ellipse cx="90" cy="40" rx="18" ry="12" transform="rotate(24 90 40)" fill="#e0f2fe" stroke={OUTLINE} strokeWidth="3.8" />
            <path d="M46 28 Q38 14 32 16" fill="none" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
            <path d="M74 28 Q82 14 88 16" fill="none" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
            <circle cx="32" cy="16" r="5" fill={OUTLINE} />
            <circle cx="88" cy="16" r="5" fill={OUTLINE} />
            <ellipse cx="60" cy="66" rx="38" ry="34" fill="#facc15" stroke={OUTLINE} strokeWidth="4.5" />
            <rect x="26" y="74" width="68" height="9" rx="4.5" fill="#1e293b" />
            <rect x="34" y="88" width="52" height="8" rx="4" fill="#1e293b" />
            <circle cx="44" cy="54" r="5.5" fill={OUTLINE} />
            <circle cx="46" cy="52" r="2" fill="#ffffff" />
            <circle cx="76" cy="54" r="5.5" fill={OUTLINE} />
            <circle cx="78" cy="52" r="2" fill="#ffffff" />
            <path d="M52 63 Q60 70 68 63" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="34" cy="62" rx="6" ry="3.5" fill="#fb7185" opacity="0.65" />
            <ellipse cx="86" cy="62" rx="6" ry="3.5" fill="#fb7185" opacity="0.65" />
          </svg>
        );

      case 'deer':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M44 34 L34 10 M38 22 L28 20 M76 34 L86 10 M82 22 L92 20" fill="none" stroke="#92400e" strokeWidth="5.5" strokeLinecap="round" />
            <ellipse cx="24" cy="48" rx="14" ry="8" transform="rotate(-22 24 48)" fill="#d97706" stroke={OUTLINE} strokeWidth="4" />
            <ellipse cx="96" cy="48" rx="14" ry="8" transform="rotate(22 96 48)" fill="#d97706" stroke={OUTLINE} strokeWidth="4" />
            <ellipse cx="60" cy="68" rx="34" ry="32" fill="#f59e0b" stroke={OUTLINE} strokeWidth="4.5" />
            <circle cx="46" cy="48" r="3.5" fill="#fef3c7" />
            <circle cx="74" cy="48" r="3.5" fill="#fef3c7" />
            <ellipse cx="60" cy="82" rx="19" ry="13" fill="#fef3c7" />
            <circle cx="46" cy="64" r="5" fill={OUTLINE} />
            <circle cx="48" cy="62" r="1.8" fill="#ffffff" />
            <circle cx="74" cy="64" r="5" fill={OUTLINE} />
            <circle cx="76" cy="62" r="1.8" fill="#ffffff" />
            <ellipse cx="60" cy="76" rx="7" ry="5" fill="#7c2d12" stroke={OUTLINE} strokeWidth="2.4" />
          </svg>
        );

      case 'hedgehog':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M16 68 L14 48 L28 40 L34 22 L52 26 L60 12 L68 26 L86 22 L92 40 L106 48 L104 68 Z" fill="#92400e" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
            <ellipse cx="60" cy="74" rx="36" ry="28" fill="#fde6c4" stroke={OUTLINE} strokeWidth="4.5" />
            <circle cx="45" cy="68" r="5" fill={OUTLINE} />
            <circle cx="47" cy="66" r="1.8" fill="#ffffff" />
            <circle cx="75" cy="68" r="5" fill={OUTLINE} />
            <circle cx="77" cy="66" r="1.8" fill="#ffffff" />
            <ellipse cx="60" cy="78" rx="6" ry="4.6" fill="#451a03" />
            <path d="M52 86 Q60 92 68 86" fill="none" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="34" cy="78" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.7" />
            <ellipse cx="86" cy="78" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.7" />
          </svg>
        );

      case 'dolphin':
        return (
          <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
            <path d="M44 26 Q62 8 68 30" fill="#06b6d4" stroke={OUTLINE} strokeWidth="4.2" strokeLinejoin="round" />
            <path d="M18 74 C22 36, 54 22, 82 36 C100 45, 108 62, 108 70 C100 72, 92 70, 88 74 C80 94, 42 102, 22 86 C18 82, 17 78, 18 74 Z" fill="#22d3ee" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M26 84 C44 92, 70 86, 82 70 C74 88, 48 96, 26 84 Z" fill="#e0f2fe" />
            <circle cx="72" cy="54" r="5" fill={OUTLINE} />
            <circle cx="74" cy="52" r="1.8" fill="#ffffff" />
            <path d="M62 72 Q76 78 88 68" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="58" cy="64" rx="6" ry="3.5" fill="#ffb3c6" opacity="0.75" />
          </svg>
        );
    }
  }
);

CuteAnimalAvatar.displayName = 'CuteAnimalAvatar';

export const FriendBadge: React.FC<{ avatarIndex: number; animalName?: string; size?: number }> = ({
  avatarIndex,
  animalName,
  size = 44,
}) => {
  const animalMeta = animalName ? getAnimalMetaByName(animalName) : null;
  const idx = Math.abs(avatarIndex) % FRIEND_COLORS.length;
  const bgHex = animalMeta ? animalMeta.color : FRIEND_COLORS[idx];
  return (
    <div
      className="rounded-full flex items-center justify-center p-1 shadow-md border-2 border-white shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: `${bgHex}38`,
      }}
    >
      {animalMeta ? (
        <CuteAnimalAvatar iconKey={animalMeta.iconKey} variant={idx} />
      ) : (
        <GameArtwork itemKey={FRIEND_ITEMS[idx]} variant={idx} />
      )}
    </div>
  );
};
