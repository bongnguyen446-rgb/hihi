export type GamePhase = 'LOBBY' | 'COUNTDOWN' | 'PLAYING' | 'ENDED';

export type SpeedLevel = 'slow' | 'medium' | 'fast';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type DurationOption = 60 | 90 | 120 | 180;

export type TargetDeviceKey = 'mouse' | 'keyboard' | 'monitor' | 'speaker' | 'laptop';

export type DistractorKey =
  // Fruits
  | 'apple'
  | 'orange'
  | 'banana'
  | 'watermelon'
  | 'strawberry'
  | 'grapes'
  // Animals (includes real_mouse to distinguish from computer mouse)
  | 'dog'
  | 'cat'
  | 'rabbit'
  | 'elephant'
  | 'duck'
  | 'real_mouse'
  // Toys
  | 'car'
  | 'ball'
  | 'teddy'
  | 'train'
  | 'kite'
  // Everyday items
  | 'shoe'
  | 'hat'
  | 'backpack'
  | 'umbrella'
  | 'spoon';

export type GameItemKey = TargetDeviceKey | DistractorKey;

export const TARGET_DEVICE_KEYS: readonly TargetDeviceKey[] = [
  'mouse',
  'keyboard',
  'monitor',
  'speaker',
  'laptop',
];

export const TARGET_DEVICE_LABELS: Record<TargetDeviceKey, string> = {
  mouse: 'Chuột máy tính',
  keyboard: 'Bàn phím',
  monitor: 'Màn hình',
  speaker: 'Loa máy tính',
  laptop: 'Laptop',
};

export const DISTRACTOR_KEYS: readonly DistractorKey[] = [
  'apple',
  'orange',
  'banana',
  'watermelon',
  'strawberry',
  'grapes',
  'dog',
  'cat',
  'rabbit',
  'elephant',
  'duck',
  'real_mouse',
  'car',
  'ball',
  'teddy',
  'train',
  'kite',
  'shoe',
  'hat',
  'backpack',
  'umbrella',
  'spoon',
];

export const PRAISE_PHRASES: readonly string[] = [
  'Giỏi lắm!',
  'Chính xác!',
  'Tuyệt vời!',
  'Cố lên nào!',
  'Xuất sắc!',
];

export interface RoomSettings {
  durationSec: DurationOption;
  objectCount: number; // 15..20
  speed: SpeedLevel;
  difficulty: DifficultyLevel;
}

export interface SpawnItem {
  id: string;
  itemKey: GameItemKey;
  variant: number; // 0..3 for targets, 0..1 for distractors
  isTarget: boolean;
  slotIndex: number;
  baseX: number; // normalized percentage 0..100
  baseY: number; // normalized percentage 0..100
  driftAmpX: number; // normalized percentage
  driftAmpY: number; // normalized percentage
  driftFreqX: number; // rad/s
  driftFreqY: number; // rad/s
  phaseOffset: number;
  rotationAmp: number; // deg
  sizeScale: number; // 0.9..1.08
  spawnAtMs: number; // relative to round startedAtMs
  despawnAtMs: number; // relative to round startedAtMs
}

export interface StudentPublic {
  machineNumber: number; // 1..25
  name: string;
  connected: boolean;
  score: number;
  correctCount: number;
  wrongCount: number;
  rank: number;
  joinedAt: number;
  avatarIndex: number; // 0..7 cute friend icon variant
}

export interface RoomSnapshot {
  code: string;
  phase: GamePhase;
  roundNumber: number;
  settings: RoomSettings;
  students: StudentPublic[];
  connectedCount: number;
  maxStudents: number;
  countdownEndsAtMs: number | null;
  startedAtMs: number | null;
  endsAtMs: number | null;
  serverNowMs: number;
  totalTargetsInSchedule: number;
}

export interface ClickAckPayload {
  itemId: string;
  accepted: boolean;
  duplicate?: boolean;
  isTarget: boolean;
  pointsAwarded: number;
  newScore: number;
  correctCount: number;
  wrongCount: number;
  praise?: string;
}

export interface StudentJoinPayload {
  roomCode: string;
  machineNumber: number;
  studentName: string;
  clientToken: string;
}

export interface StudentSessionState {
  machineNumber: number;
  name: string;
  roomCode: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  claimedIds: string[];
  avatarIndex: number;
}

export function sanitizeStudentName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

export interface NetworkInfoResponse {
  port: number;
  urls: string[];
  primaryLanUrl: string | null;
}

/** Deterministic PRNG (Mulberry32) so all students share an identical fair schedule */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Staggered non-overlapping slot coordinates inside the safe playfield (x: 8..92, y: 17..87).
 * Guarantees 20 well-spaced cells that never overlap or exit the viewport on 1366x768 or 1920x1080.
 */
interface SlotDef {
  x: number;
  y: number;
  ampX: number;
  ampY: number;
}

const SLOTS_5X4: SlotDef[] = (() => {
  const slots: SlotDef[] = [];
  const rows = 4;
  const cols = 5;
  const xMin = 10;
  const xMax = 90;
  const yMin = 19;
  const yMax = 86;
  const stepX = (xMax - xMin) / (cols - 1);
  const stepY = (yMax - yMin) / (rows - 1);
  for (let r = 0; r < rows; r++) {
    // Gentle honeycomb stagger keeps layout lively without colliding
    const rowShift = r % 2 === 0 ? -1.4 : 1.4;
    for (let c = 0; c < cols; c++) {
      const baseX = Math.max(7.5, Math.min(92.5, xMin + c * stepX + rowShift));
      const baseY = yMin + r * stepY;
      slots.push({
        x: Number(baseX.toFixed(2)),
        y: Number(baseY.toFixed(2)),
        ampX: 2.0,
        ampY: 2.3,
      });
    }
  }
  return slots;
})();

const SLOTS_4X4: SlotDef[] = (() => {
  const slots: SlotDef[] = [];
  const rows = 4;
  const cols = 4;
  const xMin = 13;
  const xMax = 87;
  const yMin = 20;
  const yMax = 86;
  const stepX = (xMax - xMin) / (cols - 1);
  const stepY = (yMax - yMin) / (rows - 1);
  for (let r = 0; r < rows; r++) {
    const rowShift = r % 2 === 0 ? -2.2 : 2.2;
    for (let c = 0; c < cols; c++) {
      const baseX = Math.max(9, Math.min(91, xMin + c * stepX + rowShift));
      const baseY = yMin + r * stepY;
      slots.push({
        x: Number(baseX.toFixed(2)),
        y: Number(baseY.toFixed(2)),
        ampX: 2.6,
        ampY: 2.5,
      });
    }
  }
  return slots;
})();

function getSlotsForCount(count: number): SlotDef[] {
  if (count <= 16) return SLOTS_4X4.slice(0, Math.max(12, count));
  return SLOTS_5X4.slice(0, Math.min(20, count));
}

function getSpeedParams(speed: SpeedLevel) {
  switch (speed) {
    case 'slow':
      return { freqMult: 0.72, lifeMinMs: 7600, lifeMaxMs: 9600, gapMs: 700 };
    case 'fast':
      return { freqMult: 1.38, lifeMinMs: 4600, lifeMaxMs: 6400, gapMs: 450 };
    case 'medium':
    default:
      return { freqMult: 1.0, lifeMinMs: 6000, lifeMaxMs: 8000, gapMs: 550 };
  }
}

/**
 * Generates an identical, fair, synchronized spawn schedule for the entire room.
 * Exact ~40% target computer devices and ~60% distractors.
 * Includes guaranteed real_mouse appearances so preschoolers practice distinguishing mouse vs real mouse.
 */
export function generateRoundSchedule(
  seed: number,
  settings: RoomSettings
): { items: SpawnItem[]; totalTargets: number } {
  const rng = createSeededRandom(seed);
  const clampedCount = Math.max(15, Math.min(20, Math.round(settings.objectCount)));
  const slots = getSlotsForCount(clampedCount);
  const totalDurationMs = settings.durationSec * 1000;
  const speedCfg = getSpeedParams(settings.speed);

  // Build weighted distractor deck based on difficulty (higher difficulty shows real_mouse more often!)
  const realMouseWeight = settings.difficulty === 'hard' ? 4 : settings.difficulty === 'medium' ? 3 : 2;
  const distractorPool: DistractorKey[] = [];
  for (const key of DISTRACTOR_KEYS) {
    const repeats = key === 'real_mouse' ? realMouseWeight : 1;
    for (let i = 0; i < repeats; i++) {
      distractorPool.push(key);
    }
  }

  // Track balanced target device queue so all 5 devices appear evenly across the round
  let targetDeck: TargetDeviceKey[] = [];
  const nextTargetKey = (): TargetDeviceKey => {
    if (targetDeck.length === 0) {
      targetDeck = [...TARGET_DEVICE_KEYS];
      // Fisher-Yates shuffle
      for (let i = targetDeck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [targetDeck[i], targetDeck[j]] = [targetDeck[j], targetDeck[i]];
      }
    }
    return targetDeck.pop()!;
  };

  // Track exact ~40% target ratio using a sliding balanced bag of 5 (2 targets, 3 distractors)
  let ratioBag: boolean[] = [];
  const nextIsTarget = (): boolean => {
    if (ratioBag.length === 0) {
      ratioBag = [true, true, false, false, false];
      for (let i = ratioBag.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [ratioBag[i], ratioBag[j]] = [ratioBag[j], ratioBag[i]];
      }
    }
    return ratioBag.pop()!;
  };

  const items: SpawnItem[] = [];
  let seq = 0;
  let totalTargets = 0;

  // Initial staggered wave: every slot has an item right from t = 0..450ms
  // Ensure exact ~40% of initial wave are target devices
  const initialTargets = Math.round(slots.length * 0.4);
  const slotOrder = slots.map((_, idx) => idx);
  for (let i = slotOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [slotOrder[i], slotOrder[j]] = [slotOrder[j], slotOrder[i]];
  }
  const initialTargetSlots = new Set(slotOrder.slice(0, initialTargets));

  const nextTimeBySlot = new Array<number>(slots.length).fill(0);

  // First pass: populate initial visible wave
  for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
    const slot = slots[slotIndex];
    const isTarget = initialTargetSlots.has(slotIndex);
    const itemKey: GameItemKey = isTarget
      ? nextTargetKey()
      : distractorPool[Math.floor(rng() * distractorPool.length)];
    const variant = isTarget ? Math.floor(rng() * 4) : Math.floor(rng() * 2);
    const spawnAtMs = Math.floor(rng() * 420);
    const life =
      speedCfg.lifeMinMs + Math.floor(rng() * (speedCfg.lifeMaxMs - speedCfg.lifeMinMs));
    const despawnAtMs = Math.min(totalDurationMs, spawnAtMs + life);

    seq += 1;
    if (isTarget) totalTargets += 1;

    items.push({
      id: `i_${seq}`,
      itemKey,
      variant,
      isTarget,
      slotIndex,
      baseX: slot.x,
      baseY: slot.y,
      driftAmpX: slot.ampX * (0.75 + rng() * 0.25),
      driftAmpY: slot.ampY * (0.75 + rng() * 0.25),
      driftFreqX: (0.75 + rng() * 0.55) * speedCfg.freqMult,
      driftFreqY: (0.65 + rng() * 0.55) * speedCfg.freqMult,
      phaseOffset: rng() * Math.PI * 2,
      rotationAmp: 4 + rng() * 6,
      sizeScale: 0.94 + rng() * 0.14,
      spawnAtMs,
      despawnAtMs,
    });

    nextTimeBySlot[slotIndex] = despawnAtMs + speedCfg.gapMs + Math.floor(rng() * 350);
  }

  // Subsequent synchronized replacements per slot until end of round
  while (true) {
    let earliestSlot = -1;
    let earliestTime = totalDurationMs - 1400;
    for (let s = 0; s < slots.length; s++) {
      if (nextTimeBySlot[s] < earliestTime) {
        earliestTime = nextTimeBySlot[s];
        earliestSlot = s;
      }
    }
    if (earliestSlot === -1) break;

    const slot = slots[earliestSlot];
    const isTarget = nextIsTarget();
    const itemKey: GameItemKey = isTarget
      ? nextTargetKey()
      : distractorPool[Math.floor(rng() * distractorPool.length)];
    const variant = isTarget ? Math.floor(rng() * 4) : Math.floor(rng() * 2);
    const spawnAtMs = earliestTime;
    const life =
      speedCfg.lifeMinMs + Math.floor(rng() * (speedCfg.lifeMaxMs - speedCfg.lifeMinMs));
    const despawnAtMs = Math.min(totalDurationMs, spawnAtMs + life);

    seq += 1;
    if (isTarget) totalTargets += 1;

    items.push({
      id: `i_${seq}`,
      itemKey,
      variant,
      isTarget,
      slotIndex: earliestSlot,
      baseX: slot.x,
      baseY: slot.y,
      driftAmpX: slot.ampX * (0.75 + rng() * 0.25),
      driftAmpY: slot.ampY * (0.75 + rng() * 0.25),
      driftFreqX: (0.75 + rng() * 0.55) * speedCfg.freqMult,
      driftFreqY: (0.65 + rng() * 0.55) * speedCfg.freqMult,
      phaseOffset: rng() * Math.PI * 2,
      rotationAmp: 4 + rng() * 6,
      sizeScale: 0.94 + rng() * 0.14,
      spawnAtMs,
      despawnAtMs,
    });

    nextTimeBySlot[earliestSlot] = despawnAtMs + speedCfg.gapMs + Math.floor(rng() * 400);
  }

  return { items, totalTargets };
}

/** Rank students by correctCount DESC, then wrongCount ASC, allowing true ties */
export function computeRankedStudents(raw: Omit<StudentPublic, 'rank'>[]): StudentPublic[] {
  const sorted = [...raw].sort((a, b) => {
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (a.wrongCount !== b.wrongCount) return a.wrongCount - b.wrongCount;
    return a.machineNumber - b.machineNumber;
  });

  const ranked: StudentPublic[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const prev = ranked[i - 1];
    const curr = sorted[i];
    const sameAsPrev =
      prev &&
      prev.correctCount === curr.correctCount &&
      prev.wrongCount === curr.wrongCount;
    ranked.push({
      ...curr,
      rank: sameAsPrev ? prev.rank : i + 1,
    });
  }
  return ranked;
}

export interface CuteAnimalMeta {
  name: string;
  itemKey: 'rabbit' | 'cat' | 'dog' | 'duck' | 'elephant' | 'teddy';
  color: string;
}

export const CUTE_ANIMAL_POOL: readonly CuteAnimalMeta[] = [
  { name: 'Thỏ Trắng', itemKey: 'rabbit', color: '#ff8cc6' },
  { name: 'Mèo Mướp', itemKey: 'cat', color: '#4ec5ff' },
  { name: 'Cún Bông', itemKey: 'dog', color: '#ff9e4f' },
  { name: 'Vịt Vàng', itemKey: 'duck', color: '#ffd43b' },
  { name: 'Voi Con', itemKey: 'elephant', color: '#38bdf8' },
  { name: 'Gấu Bông', itemKey: 'teddy', color: '#a78bfa' },
  { name: 'Thỏ Hồng', itemKey: 'rabbit', color: '#fb7185' },
  { name: 'Mèo Kem', itemKey: 'cat', color: '#fbbf24' },
  { name: 'Cún Vàng', itemKey: 'dog', color: '#f59e0b' },
  { name: 'Vịt Trắng', itemKey: 'duck', color: '#34d399' },
  { name: 'Voi Xanh', itemKey: 'elephant', color: '#60a5fa' },
  { name: 'Gấu Nâu', itemKey: 'teddy', color: '#f97316' },
  { name: 'Thỏ Bông', itemKey: 'rabbit', color: '#c084fc' },
  { name: 'Mèo Trắng', itemKey: 'cat', color: '#22d3ee' },
  { name: 'Cún Nâu', itemKey: 'dog', color: '#fb923c' },
  { name: 'Vịt Nhí', itemKey: 'duck', color: '#facc15' },
  { name: 'Voi Nhỏ', itemKey: 'elephant', color: '#818cf8' },
  { name: 'Gấu Trúc', itemKey: 'teddy', color: '#5ce679' },
  { name: 'Thỏ Kem', itemKey: 'rabbit', color: '#f472b6' },
  { name: 'Mèo Nhỏ', itemKey: 'cat', color: '#38bdf8' },
  { name: 'Cún Nhí', itemKey: 'dog', color: '#fdba74' },
  { name: 'Vịt Bông', itemKey: 'duck', color: '#fde047' },
  { name: 'Voi Hồng', itemKey: 'elephant', color: '#f472b6' },
  { name: 'Gấu Mật', itemKey: 'teddy', color: '#f59e0b' },
  { name: 'Thỏ Xinh', itemKey: 'rabbit', color: '#a78bfa' },
];

export function getAnimalMetaByName(name: string): CuteAnimalMeta | null {
  const normalized = name.trim().toLowerCase();
  return CUTE_ANIMAL_POOL.find((a) => a.name.toLowerCase() === normalized) ?? null;
}

export function pickRandomCuteAnimalName(): string {
  const idx = Math.floor(Math.random() * CUTE_ANIMAL_POOL.length);
  return CUTE_ANIMAL_POOL[idx].name;
}

export function formatMachineNumber(num: number): string {
  return num.toString().padStart(2, '0');
}

export function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
