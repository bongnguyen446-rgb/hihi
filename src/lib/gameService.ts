import { supabase, isSupabaseConfigured, isDashboardUrlMistake } from './supabaseClient';
import {
  computeRankedStudents,
  generateRoundSchedule,
  pickRandomCuteAnimalName,
  resolveUniqueRoomAnimalNames,
} from '../../shared/gameTypes';
import type {
  ClickAckPayload,
  DifficultyLevel,
  DurationOption,
  GamePhase,
  RoomSettings,
  RoomSnapshot,
  SpawnItem,
  SpeedLevel,
  StudentPublic,
} from '../../shared/gameTypes';

export interface DbRoomRow {
  id: string;
  code: string;
  teacher_id: string;
  status: GamePhase;
  round_number: number;
  current_round_id: string | null;
  duration_sec: DurationOption;
  object_count: number;
  speed: SpeedLevel;
  difficulty: DifficultyLevel;
  countdown_ends_at: string | null;
  started_at: string | null;
  ends_at: string | null;
}

export interface DbRoundRow {
  id: string;
  room_id: string;
  round_number: number;
  seed: number | string;
  duration_sec: DurationOption;
  object_count: number;
  speed: SpeedLevel;
  difficulty: DifficultyLevel;
  total_targets: number;
  status: GamePhase;
  countdown_ends_at: string;
  started_at: string;
  ends_at: string;
}

export interface DbPlayerRow {
  id: string;
  room_id: string;
  user_id: string;
  machine_number: number;
  display_name: string;
  avatar_index: number;
  score: number;
  correct_count: number;
  wrong_count: number;
  is_connected: boolean;
  joined_at: string;
}

export interface JoinRoomResult {
  ok: boolean;
  error?: string;
  room?: DbRoomRow;
  player?: DbPlayerRow;
  round?: DbRoundRow | null;
  claimedIds?: string[];
  serverNowMs?: number;
}

function requireClient() {
  if (isDashboardUrlMistake) {
    throw new Error(
      'VITE_SUPABASE_URL đang là link Dashboard (supabase.com/dashboard/...). Hãy đổi sang Project URL dạng https://<ma-du-an>.supabase.co trong Project Settings → API.'
    );
  }
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  return supabase;
}

function parseIsoMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function buildScheduleFromRound(round: DbRoundRow): {
  items: SpawnItem[];
  totalTargets: number;
} {
  const seed = Number(round.seed);
  return generateRoundSchedule(seed, {
    durationSec: round.duration_sec,
    objectCount: round.object_count,
    speed: round.speed,
    difficulty: round.difficulty,
  });
}

export function dbPlayersToPublic(rows: DbPlayerRow[], roomCode = ''): StudentPublic[] {
  const raw = rows.map((p) => ({
    machineNumber: p.machine_number,
    name: p.display_name,
    connected: p.is_connected,
    score: p.score,
    correctCount: p.correct_count,
    wrongCount: p.wrong_count,
    joinedAt: parseIsoMs(p.joined_at) ?? Date.now(),
    avatarIndex: p.avatar_index,
  }));
  const uniqueAnimals = resolveUniqueRoomAnimalNames(raw, roomCode);
  return computeRankedStudents(uniqueAnimals);
}

export function buildRoomSnapshot(
  room: DbRoomRow,
  playerRows: DbPlayerRow[],
  serverNowMs: number,
  totalTargetsInSchedule = 0
): RoomSnapshot {
  const ranked = dbPlayersToPublic(playerRows, room.code);
  return {
    code: room.code,
    phase: room.status,
    roundNumber: room.round_number,
    settings: {
      durationSec: room.duration_sec,
      objectCount: room.object_count,
      speed: room.speed,
      difficulty: room.difficulty,
    },
    students: ranked,
    connectedCount: ranked.filter((s) => s.connected).length,
    maxStudents: 25,
    countdownEndsAtMs: parseIsoMs(room.countdown_ends_at),
    startedAtMs: parseIsoMs(room.started_at),
    endsAtMs: parseIsoMs(room.ends_at),
    serverNowMs,
    totalTargetsInSchedule,
  };
}

// -----------------------------------------------------------------------------
// AUTH HELPERS
// -----------------------------------------------------------------------------
export async function getCurrentSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

export async function ensureStudentAnonymousAuth() {
  const sb = requireClient();
  const { data: sessionData } = await sb.auth.getSession();
  if (sessionData.session?.user) {
    return sessionData.session.user;
  }
  const { data, error } = await sb.auth.signInAnonymously();
  if (error || !data.user) {
    const raw = (error?.message || '').toLowerCase();
    if (raw.includes('anonymous sign-ins are disabled') || raw.includes('anonymous')) {
      throw new Error(
        'Chưa bật đăng nhập ẩn danh cho học sinh. Vào Supabase Dashboard → Authentication → Sign In / Providers → bật "Enable Anonymous Sign-Ins" → Save rồi thử lại nhé!'
      );
    }
    throw new Error(
      error?.message ||
        'Không thể khởi tạo phiên học sinh. Vui lòng bật Anonymous Sign-Ins trong Supabase Authentication.'
    );
  }
  return data.user;
}

function mapAuthErrorMessage(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('404') || msg.includes('not found') || msg.includes('requested path is invalid')) {
    return 'Lỗi 404 từ Supabase: Kiểm tra lại VITE_SUPABASE_URL (phải có dạng https://<ma-du-an>.supabase.co, không dư đường dẫn phía sau) và đảm bảo đã chạy supabase/schema.sql.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email chưa được xác thực trên Supabase. Vào Authentication → Users → bật xác thực email (hoặc xóa user tạo lại và tích "Auto Confirm User").';
  }
  if (msg.includes('invalid login credentials')) {
    return 'Supabase báo sai email hoặc mật khẩu (Invalid login credentials). Hãy kiểm tra lại đúng mật khẩu đã đặt trên Supabase, tắt Caps Lock, và kiểm tra đúng Project URL.';
  }
  if (msg.includes('invalid api key') || msg.includes('api key')) {
    return 'Khóa VITE_SUPABASE_PUBLISHABLE_KEY không hợp lệ hoặc không khớp với dự án Supabase.';
  }
  if (msg.includes('email logins are disabled') || msg.includes('provider is not enabled')) {
    return 'Đăng nhập bằng Email đang bị tắt. Vào Supabase → Authentication → Sign In / Providers → bật Email.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Không kết nối được tới máy chủ Supabase. Hãy kiểm tra VITE_SUPABASE_URL và kết nối mạng.';
  }
  if (msg.includes('too many requests') || msg.includes('rate limit')) {
    return 'Bạn thử đăng nhập quá nhiều lần liên tiếp. Vui lòng đợi khoảng 1 phút rồi thử lại.';
  }
  return `Không thể đăng nhập: ${rawMessage}`;
}

export async function signInTeacher(email: string, password: string) {
  const sb = requireClient();
  const { data, error } = await sb.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.user) {
    throw new Error(mapAuthErrorMessage(error?.message || 'Unknown error'));
  }
  const authorized = await checkIsAuthorizedTeacher();
  return { user: data.user, authorized };
}

export async function signOutUser() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function checkIsAuthorizedTeacher(): Promise<boolean> {
  const sb = requireClient();
  const { data, error } = await sb.rpc('is_authorized_teacher');
  if (error) return false;
  return Boolean(data);
}

// -----------------------------------------------------------------------------
// TIME SYNC
// -----------------------------------------------------------------------------
export async function fetchServerClockOffsetMs(): Promise<{
  serverNowMs: number;
  offsetMs: number;
}> {
  const sb = requireClient();
  const t0 = Date.now();
  const { data, error } = await sb.rpc('get_server_time');
  const t1 = Date.now();
  if (error || !data) {
    return { serverNowMs: t1, offsetMs: 0 };
  }
  const serverNowMs = Date.parse(String(data));
  const rttHalf = (t1 - t0) / 2;
  return {
    serverNowMs,
    offsetMs: serverNowMs - (t0 + rttHalf),
  };
}

// -----------------------------------------------------------------------------
// TEACHER RPCs
// -----------------------------------------------------------------------------
export async function createRoom(settings?: Partial<RoomSettings>): Promise<DbRoomRow> {
  const sb = requireClient();
  const { data, error } = await sb.rpc('create_room', {
    p_duration_sec: settings?.durationSec ?? 90,
    p_object_count: settings?.objectCount ?? 16,
    p_speed: settings?.speed ?? 'medium',
    p_difficulty: settings?.difficulty ?? 'medium',
  });
  if (error || !data) {
    throw new Error(error?.message || 'Không thể tạo phòng thi.');
  }
  return data as DbRoomRow;
}

export async function fetchLatestTeacherRoom(): Promise<DbRoomRow | null> {
  const sb = requireClient();
  const { data: sess } = await sb.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) return null;

  const { data, error } = await sb
    .from('rooms')
    .select('*')
    .eq('teacher_id', uid)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return data as DbRoomRow;
}

export async function fetchRoomById(roomId: string): Promise<DbRoomRow | null> {
  const sb = requireClient();
  const { data, error } = await sb
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .maybeSingle();
  if (error || !data) return null;
  return data as DbRoomRow;
}

export async function fetchRoomPlayersOrNull(roomId: string): Promise<DbPlayerRow[] | null> {
  const sb = requireClient();
  const { data, error } = await sb
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .order('correct_count', { ascending: false })
    .order('wrong_count', { ascending: true })
    .order('machine_number', { ascending: true });
  if (error || !data) return null;
  return data as DbPlayerRow[];
}

export async function fetchRoomPlayers(roomId: string): Promise<DbPlayerRow[]> {
  const rows = await fetchRoomPlayersOrNull(roomId);
  return rows ?? [];
}

export async function fetchRoundById(roundId: string): Promise<DbRoundRow | null> {
  const sb = requireClient();
  const { data, error } = await sb
    .from('game_rounds')
    .select(
      'id, room_id, round_number, seed, duration_sec, object_count, speed, difficulty, total_targets, status, countdown_ends_at, started_at, ends_at'
    )
    .eq('id', roundId)
    .maybeSingle();
  if (error || !data) return null;
  return data as DbRoundRow;
}

export async function updateRoomSettings(
  roomId: string,
  settings: RoomSettings
): Promise<DbRoomRow> {
  const sb = requireClient();
  const { data, error } = await sb.rpc('update_room_settings', {
    p_room_id: roomId,
    p_duration_sec: settings.durationSec,
    p_object_count: settings.objectCount,
    p_speed: settings.speed,
    p_difficulty: settings.difficulty,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Không thể cập nhật cài đặt phòng.');
  }
  return data as DbRoomRow;
}

export async function kickPlayer(roomId: string, machineNumber: number): Promise<void> {
  const sb = requireClient();
  const { error } = await sb.rpc('kick_player', {
    p_room_id: roomId,
    p_machine_number: machineNumber,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function startRound(room: DbRoomRow): Promise<{
  room: DbRoomRow;
  round: DbRoundRow;
  serverNowMs: number;
}> {
  const sb = requireClient();
  // Generate cryptographically random seed & synchronized schedule once for the round
  const seedBuf = new Uint32Array(1);
  crypto.getRandomValues(seedBuf);
  const seed = Math.max(1, seedBuf[0] % 2147483000);

  const schedule = generateRoundSchedule(seed, {
    durationSec: room.duration_sec,
    objectCount: room.object_count,
    speed: room.speed,
    difficulty: room.difficulty,
  });

  const targetItemIds = schedule.items.filter((i) => i.isTarget).map((i) => i.id);
  const distractorItemIds = schedule.items.filter((i) => !i.isTarget).map((i) => i.id);

  const { data, error } = await sb.rpc('start_round', {
    p_room_id: room.id,
    p_seed: seed,
    p_target_item_ids: targetItemIds,
    p_distractor_item_ids: distractorItemIds,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Không thể bắt đầu lượt chơi.');
  }
  return {
    room: data.room as DbRoomRow,
    round: data.round as DbRoundRow,
    serverNowMs: Date.parse(String(data.server_now)) || Date.now(),
  };
}

export async function endRound(roomId: string): Promise<DbRoomRow> {
  const sb = requireClient();
  const { data, error } = await sb.rpc('end_round', { p_room_id: roomId });
  if (error || !data) {
    throw new Error(error?.message || 'Không thể kết thúc lượt chơi.');
  }
  return data as DbRoomRow;
}

export async function replayRound(roomId: string): Promise<DbRoomRow> {
  const sb = requireClient();
  const { data, error } = await sb.rpc('replay_round', { p_room_id: roomId });
  if (error || !data) {
    throw new Error(error?.message || 'Không thể mở lượt chơi lại.');
  }
  return data as DbRoomRow;
}

// -----------------------------------------------------------------------------
// STUDENT RPCs
// -----------------------------------------------------------------------------
export async function lookupRoomMachines(code: string): Promise<{
  found: boolean;
  playerCount: number;
  maxStudents: number;
}> {
  await ensureStudentAnonymousAuth();
  const sb = requireClient();
  const { data, error } = await sb.rpc('lookup_room_machines', { p_code: code });
  if (error || !data || !data.found) {
    return { found: false, playerCount: 0, maxStudents: 25 };
  }
  return {
    found: true,
    playerCount: Number(data.player_count || 0),
    maxStudents: Number(data.max_students || 25),
  };
}

export async function joinRoom(code: string): Promise<JoinRoomResult> {
  await ensureStudentAnonymousAuth();
  const sb = requireClient();
  const animalName = pickRandomCuteAnimalName();
  const { data, error } = await sb.rpc('join_room', {
    p_code: code,
    p_display_name: animalName,
  });
  if (error || !data) {
    return { ok: false, error: error?.message || 'Không thể vào phòng. Bé thử lại nhé!' };
  }
  if (!data.ok) {
    return { ok: false, error: String(data.error || 'Không thể vào phòng.') };
  }
  return {
    ok: true,
    room: data.room as DbRoomRow,
    player: data.player as DbPlayerRow,
    round: (data.round as DbRoundRow | null) ?? null,
    claimedIds: Array.isArray(data.claimed_ids) ? (data.claimed_ids as string[]) : [],
    serverNowMs: Date.parse(String(data.server_now)) || Date.now(),
  };
}

export async function syncStudentSession(roomId: string): Promise<JoinRoomResult> {
  const sb = requireClient();
  const { data: sess } = await sb.auth.getSession();
  if (!sess.session) {
    return { ok: false };
  }
  const { data, error } = await sb.rpc('sync_student_session', { p_room_id: roomId });
  if (error || !data || !data.ok) {
    return { ok: false };
  }
  return {
    ok: true,
    room: data.room as DbRoomRow,
    player: data.player as DbPlayerRow,
    round: (data.round as DbRoundRow | null) ?? null,
    claimedIds: Array.isArray(data.claimed_ids) ? (data.claimed_ids as string[]) : [],
    serverNowMs: Date.parse(String(data.server_now)) || Date.now(),
  };
}

export async function leaveRoom(roomId: string): Promise<void> {
  const sb = requireClient();
  await sb.rpc('leave_room', { p_room_id: roomId });
}

export async function submitClickEvent(
  roomId: string,
  roundId: string,
  itemId: string
): Promise<ClickAckPayload | null> {
  const sb = requireClient();
  const { data, error } = await sb.rpc('submit_click_event', {
    p_room_id: roomId,
    p_round_id: roundId,
    p_item_id: itemId,
  });
  if (error || !data) return null;
  return {
    itemId,
    accepted: Boolean(data.accepted),
    duplicate: Boolean(data.duplicate),
    isTarget: Boolean(data.is_target),
    pointsAwarded: Number(data.points_awarded || 0),
    newScore: Number(data.new_score || 0),
    correctCount: Number(data.correct_count || 0),
    wrongCount: Number(data.wrong_count || 0),
  };
}

// -----------------------------------------------------------------------------
// REALTIME SUBSCRIPTIONS (TỐI ƯU HẠN MỨC FREE PLAN!)
// -----------------------------------------------------------------------------

// Active room broadcast channels reused for instant low-latency Start/End/Replay & score nudges
const activeTeacherBroadcastChannels = new Map<string, ReturnType<NonNullable<typeof supabase>['channel']>>();
const activeStudentBroadcastChannels = new Map<string, ReturnType<NonNullable<typeof supabase>['channel']>>();

export function broadcastRoomUpdate(room: DbRoomRow) {
  const ch = activeTeacherBroadcastChannels.get(room.id);
  if (!ch) return;
  ch.send({
    type: 'broadcast',
    event: 'room_update',
    payload: { room },
  }).catch(() => {});
}

export function broadcastScoreNudge(roomId: string) {
  const ch = activeStudentBroadcastChannels.get(roomId);
  if (!ch) return;
  ch.send({
    type: 'broadcast',
    event: 'score_changed',
    payload: { roomId, ts: Date.now() },
  }).catch(() => {});
}

export function broadcastPlayerNudge(roomId: string) {
  const ch = activeStudentBroadcastChannels.get(roomId);
  if (!ch) return;
  ch.send({
    type: 'broadcast',
    event: 'player_changed',
    payload: { roomId, ts: Date.now() },
  }).catch(() => {});
}

/**
 * Teacher subscribes to rooms + players for real-time 25-student lobby & TOP 5 live leaderboard,
 * and opens the shared broadcast channel to nudge students on Start/End/Replay and receive join/score nudges.
 */
export function subscribeTeacherRoom(
  roomId: string,
  handlers: {
    onRoomChange: (room: DbRoomRow) => void;
    onPlayerUpsert: (player: DbPlayerRow) => void;
    onPlayerDelete: (playerId: string) => void;
    onScoreNudge?: () => void;
  }
) {
  const sb = requireClient();
  const channel = sb
    .channel(`teacher-room-${roomId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
      (payload) => {
        if (payload.new) handlers.onRoomChange(payload.new as DbRoomRow);
      }
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
      (payload) => {
        if (payload.new) handlers.onPlayerUpsert(payload.new as DbPlayerRow);
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
      (payload) => {
        if (payload.new) handlers.onPlayerUpsert(payload.new as DbPlayerRow);
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
      (payload) => {
        const oldId = (payload.old as { id?: string } | null)?.id;
        if (oldId) handlers.onPlayerDelete(oldId);
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        handlers.onScoreNudge?.();
      }
    });

  const signalChannel = sb
    .channel(`room-sync-${roomId}`, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'score_changed' }, () => {
      handlers.onScoreNudge?.();
    })
    .on('broadcast', { event: 'player_changed' }, () => {
      handlers.onScoreNudge?.();
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        handlers.onScoreNudge?.();
      }
    });
  activeTeacherBroadcastChannels.set(roomId, signalChannel);

  return () => {
    activeTeacherBroadcastChannels.delete(roomId);
    sb.removeChannel(signalChannel);
    sb.removeChannel(channel);
  };
}

/**
 * Student subscribes ONLY to the tiny `rooms` row + instant broadcast signal during gameplay.
 * `subscribeFriends` is enabled ONLY while in LOBBY so students NEVER receive
 * 25x live score fan-out messages during active play! (Saves Supabase Free Plan quota!)
 */
export function subscribeStudentRoom(
  roomId: string,
  subscribeFriends: boolean,
  handlers: {
    onRoomChange: (room: DbRoomRow) => void;
    onPlayerUpsert?: (player: DbPlayerRow) => void;
    onPlayerDelete?: (playerId: string) => void;
  }
) {
  const sb = requireClient();
  let channel = sb.channel(`student-room-${roomId}-${subscribeFriends ? 'lobby' : 'play'}`).on(
    'postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
    (payload) => {
      if (payload.new) handlers.onRoomChange(payload.new as DbRoomRow);
    }
  );

  if (subscribeFriends && handlers.onPlayerUpsert && handlers.onPlayerDelete) {
    channel = channel
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onPlayerUpsert?.(payload.new as DbPlayerRow);
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const oldId = (payload.old as { id?: string } | null)?.id;
          if (oldId) handlers.onPlayerDelete?.(oldId);
        }
      );
  }

  channel.subscribe();

  const signalChannel = sb
    .channel(`room-sync-${roomId}`, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'room_update' }, (msg) => {
      const room = (msg?.payload as { room?: DbRoomRow } | undefined)?.room;
      if (room && room.id === roomId) {
        handlers.onRoomChange(room);
      }
    })
    .subscribe((status) => {
      // Immediately notify teacher that this student is in the room!
      if (status === 'SUBSCRIBED') {
        signalChannel
          .send({
            type: 'broadcast',
            event: 'player_changed',
            payload: { roomId, ts: Date.now() },
          })
          .catch(() => {});
      }
    });
  activeStudentBroadcastChannels.set(roomId, signalChannel);

  return () => {
    activeStudentBroadcastChannels.delete(roomId);
    sb.removeChannel(signalChannel);
    sb.removeChannel(channel);
  };
}
