import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildRoomSnapshot,
  buildScheduleFromRound,
  checkIsAuthorizedTeacher,
  createRoom,
  endRound,
  fetchLatestTeacherRoom,
  fetchRoomPlayers,
  fetchRoundById,
  fetchServerClockOffsetMs,
  getCurrentSession,
  joinRoom,
  kickPlayer,
  leaveRoom,
  lookupRoomMachines,
  replayRound,
  signOutUser,
  startRound,
  submitClickEvent,
  subscribeStudentRoom,
  subscribeTeacherRoom,
  syncStudentSession,
  updateRoomSettings,
} from './lib/gameService';
import type { DbPlayerRow, DbRoomRow, DbRoundRow } from './lib/gameService';
import { isSupabaseConfigured } from './lib/supabaseClient';
import type { ClickAckPayload, RoomSettings, SpawnItem } from '../shared/gameTypes';
import { WelcomeScreen } from './components/WelcomeScreen';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { StudentFlow } from './components/StudentFlow';
import { SupabaseSetupModal } from './components/SupabaseSetupModal';
import { audioEngine } from './utils/audioEngine';

type AppRole = 'welcome' | 'teacher' | 'student';

const STUDENT_ROOM_STORAGE_KEY = 'btmn_supabase_student_room_v1';

export default function App() {
  const [role, setRole] = useState<AppRole>('welcome');
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [showConfigNotice, setShowConfigNotice] = useState(false);

  // Supabase authoritative room / round / player state
  const [roomRow, setRoomRow] = useState<DbRoomRow | null>(null);
  const [roundRow, setRoundRow] = useState<DbRoundRow | null>(null);
  const [playerRows, setPlayerRows] = useState<DbPlayerRow[]>([]);
  const [schedule, setSchedule] = useState<SpawnItem[]>([]);
  const [totalTargets, setTotalTargets] = useState(0);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [serverNowMs, setServerNowMs] = useState(() => Date.now());
  const [remainingSec, setRemainingSec] = useState(90);

  // Effective synchronized phase derived from server timestamps!
  // Clients transition COUNTDOWN -> PLAYING and PLAYING -> ENDED locally in lockstep
  // with zero per-second DB writes!
  const effectivePhase = useMemo(() => {
    if (!roomRow) return 'LOBBY' as const;
    if (roomRow.status === 'LOBBY' || roomRow.status === 'ENDED') return roomRow.status;

    const nowMs = Date.now() + clockOffsetMs;
    const startedMs = roomRow.started_at ? Date.parse(roomRow.started_at) : null;
    const endsMs = roomRow.ends_at ? Date.parse(roomRow.ends_at) : null;

    if (endsMs && nowMs >= endsMs) return 'ENDED' as const;
    if (startedMs && nowMs >= startedMs) return 'PLAYING' as const;
    return 'COUNTDOWN' as const;
  }, [roomRow, clockOffsetMs, remainingSec]);

  // Teacher auth state
  const [teacherAuthReady, setTeacherAuthReady] = useState(false);
  const [teacherAuthorized, setTeacherAuthorized] = useState(false);
  const [unauthorizedTeacherEmail, setUnauthorizedTeacherEmail] = useState<string | null>(null);

  // Student state
  const [studentJoined, setStudentJoined] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentScore, setStudentScore] = useState(0);
  const [studentCorrect, setStudentCorrect] = useState(0);
  const [claimedIds, setClaimedIds] = useState<Set<string>>(() => new Set());
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [roomLookupInfo, setRoomLookupInfo] = useState<{ found: boolean; playerCount: number } | null>(null);
  const [initialRoomCode, setInitialRoomCode] = useState('');

  const endedAnnouncedForRoundRef = useRef<string | null>(null);
  const teacherAutoEndedRoundRef = useRef<string | null>(null);

  const snapshot = useMemo(() => {
    if (!roomRow) return null;
    const base = buildRoomSnapshot(roomRow, playerRows, serverNowMs, totalTargets);
    return {
      ...base,
      phase: effectivePhase,
    };
  }, [roomRow, playerRows, serverNowMs, totalTargets, effectivePhase]);

  // Sync server clock offset helper
  const refreshServerClock = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { serverNowMs: sNow, offsetMs } = await fetchServerClockOffsetMs();
    setServerNowMs(sNow);
    setClockOffsetMs(offsetMs);
  }, []);

  // Load round schedule from seed
  const hydrateRound = useCallback(async (roundId: string | null) => {
    if (!roundId) {
      setRoundRow(null);
      setSchedule([]);
      setTotalTargets(0);
      return;
    }
    const r = await fetchRoundById(roundId);
    if (!r) return;
    setRoundRow(r);
    const built = buildScheduleFromRound(r);
    setSchedule(built.items);
    setTotalTargets(built.totalTargets);
  }, []);

  // Initial URL ?room=XXXX check & audio unlock
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room')?.replace(/\D/g, '').slice(0, 6);
    if (roomParam && roomParam.length >= 4) {
      setInitialRoomCode(roomParam);
      if (isSupabaseConfigured) {
        setRole('student');
      }
    }
  }, []);

  useEffect(() => {
    const unlock = () => {
      audioEngine.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Restore student session on page reload via Supabase Anonymous Auth persisted session
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const savedRoomId = (() => {
      try {
        return sessionStorage.getItem(STUDENT_ROOM_STORAGE_KEY);
      } catch {
        return null;
      }
    })();

    if (!savedRoomId) return;

    (async () => {
      const res = await syncStudentSession(savedRoomId);
      if (res.ok && res.room && res.player) {
        await refreshServerClock();
        setRole('student');
        setRoomRow(res.room);
        setStudentJoined(true);
        setStudentName(res.player.display_name);
        setStudentScore(res.player.score);
        setStudentCorrect(res.player.correct_count);
        setClaimedIds(new Set(res.claimedIds || []));
        if (res.round) {
          setRoundRow(res.round);
          const built = buildScheduleFromRound(res.round);
          setSchedule(built.items);
          setTotalTargets(built.totalTargets);
        }
        const friends = await fetchRoomPlayers(res.room.id);
        setPlayerRows(friends);
      } else {
        try {
          sessionStorage.removeItem(STUDENT_ROOM_STORAGE_KEY);
        } catch {}
      }
    })();
  }, [refreshServerClock]);

  // Smooth local countdown clock derived from server started_at / ends_at (zero DB polling!)
  useEffect(() => {
    if (!roomRow) return;
    if (roomRow.status === 'LOBBY') {
      setRemainingSec(roomRow.duration_sec);
      return;
    }
    if (roomRow.status === 'ENDED') {
      setRemainingSec(0);
      return;
    }
    if (!roomRow.ends_at) return;

    const endsMs = Date.parse(roomRow.ends_at);
    const tick = () => {
      const nowServer = Date.now() + clockOffsetMs;
      setRemainingSec(Math.max(0, (endsMs - nowServer) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 120);
    return () => window.clearInterval(id);
  }, [roomRow?.status, roomRow?.ends_at, roomRow?.duration_sec, clockOffsetMs]);

  // Play victory sound + Vietnamese celebration voice once per finished round
  useEffect(() => {
    if (!roomRow || role === 'welcome') return;
    const roundKey = roomRow.current_round_id || `${roomRow.id}_${roomRow.round_number}`;
    if (effectivePhase === 'ENDED' && endedAnnouncedForRoundRef.current !== roundKey) {
      endedAnnouncedForRoundRef.current = roundKey;
      audioEngine.playVictoryFanfare();
      if (role === 'teacher') {
        audioEngine.speakVi('Chúc mừng các siêu nhí công nghệ!', { force: true });
        // Teacher commits authoritative ENDED status to DB once so late joiners see ENDED
        if (roomRow.status !== 'ENDED' && teacherAutoEndedRoundRef.current !== roundKey) {
          teacherAutoEndedRoundRef.current = roundKey;
          endRound(roomRow.id).catch(() => {});
        }
      } else if (role === 'student') {
        audioEngine.speakVi('Chúc mừng bé! Bé là siêu nhí công nghệ!', { force: true });
      }
    }
  }, [effectivePhase, roomRow, role]);

  // Sync background music mode
  useEffect(() => {
    if (!snapshot || role === 'welcome') {
      audioEngine.setMusicMode('lobby');
      return;
    }
    if (snapshot.phase === 'LOBBY') audioEngine.setMusicMode('lobby');
    else if (snapshot.phase === 'COUNTDOWN') audioEngine.setMusicMode('play');
    else if (snapshot.phase === 'PLAYING') {
      audioEngine.setMusicMode(remainingSec <= 10 ? 'urgent' : 'play');
    } else if (snapshot.phase === 'ENDED') audioEngine.setMusicMode('victory');
  }, [snapshot?.phase, remainingSec <= 10, role]);

  // ---- SUPABASE REALTIME: TEACHER SUBSCRIPTION (rooms + all 25 players) ----
  useEffect(() => {
    if (role !== 'teacher' || !roomRow?.id || !isSupabaseConfigured) return;

    const unsubscribe = subscribeTeacherRoom(roomRow.id, {
      onRoomChange: (updated) => {
        setRoomRow(updated);
        if (updated.current_round_id !== roomRow.current_round_id) {
          hydrateRound(updated.current_round_id);
        }
      },
      onPlayerUpsert: (player) => {
        setPlayerRows((prev) => {
          const idx = prev.findIndex((p) => p.id === player.id);
          if (idx === -1) {
            audioEngine.playPlayerJoin();
            return [...prev, player];
          }
          const next = [...prev];
          next[idx] = player;
          return next;
        });
      },
      onPlayerDelete: (playerId) => {
        setPlayerRows((prev) => prev.filter((p) => p.id !== playerId));
      },
    });

    return unsubscribe;
  }, [role, roomRow?.id, roomRow?.current_round_id, hydrateRound]);

  // ---- SUPABASE REALTIME: STUDENT SUBSCRIPTION (QUOTA OPTIMIZED!) ----
  // Students subscribe to `players` ONLY while in LOBBY.
  // During COUNTDOWN/PLAYING they subscribe ONLY to the 1-row `rooms` status change!
  const studentSubscribeFriends = roomRow?.status === 'LOBBY';
  useEffect(() => {
    if (role !== 'student' || !studentJoined || !roomRow?.id || !isSupabaseConfigured) return;

    const unsubscribe = subscribeStudentRoom(roomRow.id, studentSubscribeFriends, {
      onRoomChange: async (updated) => {
        const prevStatus = roomRow.status;
        setRoomRow(updated);

        if (updated.status === 'COUNTDOWN' && updated.current_round_id) {
          await refreshServerClock();
          setClaimedIds(new Set());
          setStudentScore(0);
          setStudentCorrect(0);
          await hydrateRound(updated.current_round_id);
        } else if (updated.status === 'LOBBY' && prevStatus !== 'LOBBY') {
          setRoundRow(null);
          setSchedule([]);
          setClaimedIds(new Set());
          setStudentScore(0);
          setStudentCorrect(0);
          const friends = await fetchRoomPlayers(updated.id);
          setPlayerRows(friends);
        }
      },
      onPlayerUpsert: (player) => {
        setPlayerRows((prev) => {
          const idx = prev.findIndex((p) => p.id === player.id);
          if (idx === -1) return [...prev, player];
          const next = [...prev];
          next[idx] = player;
          return next;
        });
      },
      onPlayerDelete: (playerId) => {
        setPlayerRows((prev) => prev.filter((p) => p.id !== playerId));
      },
    });

    return unsubscribe;
  }, [
    role,
    studentJoined,
    roomRow?.id,
    roomRow?.status,
    studentSubscribeFriends,
    hydrateRound,
    refreshServerClock,
  ]);

  // ---- AUDIO HANDLERS ----
  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      if (!next) {
        audioEngine.playSoundPreview();
      }
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback(
    (v: number) => {
      setVolume(v);
      audioEngine.setVolume(v);
      if (v > 0 && muted) {
        setMuted(false);
        audioEngine.setMuted(false);
      }
    },
    [muted]
  );

  // ---- TEACHER AUTH & ROOM SETUP ----
  const loadOrCreateTeacherRoom = useCallback(async () => {
    setTeacherAuthReady(false);
    setUnauthorizedTeacherEmail(null);
    try {
      const session = await getCurrentSession();

      if (!session?.user || session.user.is_anonymous) {
        setTeacherAuthorized(false);
        return;
      }

      const authorized = await checkIsAuthorizedTeacher();
      if (!authorized) {
        setTeacherAuthorized(false);
        setUnauthorizedTeacherEmail(session.user.email || 'Tài khoản này');
        return;
      }

      setTeacherAuthorized(true);
      await refreshServerClock();
      let room = await fetchLatestTeacherRoom();
      if (!room) {
        room = await createRoom();
      }
      setRoomRow(room);
      const players = await fetchRoomPlayers(room.id);
      setPlayerRows(players);
      if (room.current_round_id) {
        await hydrateRound(room.current_round_id);
      }
    } catch {
      setTeacherAuthorized(false);
    } finally {
      setTeacherAuthReady(true);
    }
  }, [refreshServerClock, hydrateRound]);

  const handleSelectRole = async (nextRole: 'student' | 'teacher') => {
    if (!isSupabaseConfigured) {
      setShowConfigNotice(true);
      return;
    }
    if (nextRole === 'teacher') {
      setRole('teacher');
      await loadOrCreateTeacherRoom();
    } else {
      setRole('student');
    }
  };

  const handleCreateNewRoom = useCallback(async () => {
    const newRoom = await createRoom();
    audioEngine.playRoomCreated();
    setRoomRow(newRoom);
    setPlayerRows([]);
    setRoundRow(null);
    setSchedule([]);
    setTotalTargets(0);
    endedAnnouncedForRoundRef.current = null;
    teacherAutoEndedRoundRef.current = null;
  }, []);

  const handleUpdateSettings = useCallback(
    async (partial: Partial<RoomSettings>) => {
      if (!roomRow) return;
      const merged: RoomSettings = {
        durationSec: partial.durationSec ?? roomRow.duration_sec,
        objectCount: partial.objectCount ?? roomRow.object_count,
        speed: partial.speed ?? roomRow.speed,
        difficulty: partial.difficulty ?? roomRow.difficulty,
      };
      const updated = await updateRoomSettings(roomRow.id, merged);
      setRoomRow(updated);
    },
    [roomRow]
  );

  const handleStartRound = useCallback(async () => {
    if (!roomRow) return;
    await refreshServerClock();
    const res = await startRound(roomRow);
    setRoomRow(res.room);
    setRoundRow(res.round);
    setPlayerRows((prev) =>
      prev.map((p) => ({ ...p, score: 0, correct_count: 0, wrong_count: 0 }))
    );
    const built = buildScheduleFromRound(res.round);
    setSchedule(built.items);
    setTotalTargets(built.totalTargets);
    endedAnnouncedForRoundRef.current = null;
    teacherAutoEndedRoundRef.current = null;
  }, [roomRow, refreshServerClock]);

  const handleEndRound = useCallback(async () => {
    if (!roomRow) return;
    const updated = await endRound(roomRow.id);
    setRoomRow(updated);
  }, [roomRow]);

  const handleReplayRound = useCallback(async () => {
    if (!roomRow) return;
    const updated = await replayRound(roomRow.id);
    setRoomRow(updated);
    setRoundRow(null);
    setSchedule([]);
    setTotalTargets(0);
    setPlayerRows((prev) =>
      prev.map((p) => ({ ...p, score: 0, correct_count: 0, wrong_count: 0 }))
    );
    endedAnnouncedForRoundRef.current = null;
    teacherAutoEndedRoundRef.current = null;
  }, [roomRow]);

  const handleKickStudent = useCallback(
    async (machineNumber: number) => {
      if (!roomRow) return;
      await kickPlayer(roomRow.id, machineNumber);
      setPlayerRows((prev) => prev.filter((p) => p.machine_number !== machineNumber));
    },
    [roomRow]
  );

  const handleTeacherSignOut = useCallback(async () => {
    await signOutUser();
    setRoomRow(null);
    setPlayerRows([]);
    setRoundRow(null);
    setTeacherAuthorized(false);
    setUnauthorizedTeacherEmail(null);
    setRole('welcome');
  }, []);

  // ---- STUDENT HANDLERS ----
  const handleLookupRoom = useCallback(async (code: string) => {
    if (!isSupabaseConfigured) return;
    try {
      const info = await lookupRoomMachines(code);
      setRoomLookupInfo({ found: info.found, playerCount: info.playerCount });
    } catch {
      setRoomLookupInfo(null);
    }
  }, []);

  const handleStudentJoin = useCallback(
    async (code: string, name: string) => {
      setJoinError(null);
      setJoining(true);
      try {
        const res = await joinRoom(code, name);
        if (!res.ok || !res.room || !res.player) {
          setJoinError(res.error || 'Không thể vào phòng. Bé thử lại nhé!');
          await handleLookupRoom(code);
          return;
        }
        await refreshServerClock();
        setRoomRow(res.room);
        setStudentJoined(true);
        setStudentName(res.player.display_name);
        setStudentScore(res.player.score);
        setStudentCorrect(res.player.correct_count);
        setClaimedIds(new Set(res.claimedIds || []));
        if (res.round) {
          setRoundRow(res.round);
          const built = buildScheduleFromRound(res.round);
          setSchedule(built.items);
          setTotalTargets(built.totalTargets);
        } else {
          setRoundRow(null);
          setSchedule([]);
        }
        const friends = await fetchRoomPlayers(res.room.id);
        setPlayerRows(friends);
        try {
          sessionStorage.setItem(STUDENT_ROOM_STORAGE_KEY, res.room.id);
        } catch {}
      } catch (err) {
        setJoinError(err instanceof Error ? err.message : 'Không thể kết nối máy chủ.');
      } finally {
        setJoining(false);
      }
    },
    [handleLookupRoom, refreshServerClock]
  );

  const handleStudentLeave = useCallback(async () => {
    if (roomRow?.id) {
      await leaveRoom(roomRow.id).catch(() => {});
    }
    try {
      sessionStorage.removeItem(STUDENT_ROOM_STORAGE_KEY);
    } catch {}
    setStudentJoined(false);
    setStudentScore(0);
    setStudentCorrect(0);
    setClaimedIds(new Set());
    setSchedule([]);
    setRoundRow(null);
    setRoomRow(null);
    setPlayerRows([]);
  }, [roomRow?.id]);

  const handleClickItem = useCallback(
    async (itemId: string): Promise<ClickAckPayload | null> => {
      if (!roomRow?.id || !roundRow?.id) return null;
      const ack = await submitClickEvent(roomRow.id, roundRow.id, itemId);
      if (ack) {
        setStudentScore(ack.newScore);
        setStudentCorrect(ack.correctCount);
        if (ack.accepted && ack.isTarget) {
          setClaimedIds((prev) => {
            const next = new Set(prev);
            next.add(itemId);
            return next;
          });
        }
      }
      return ack;
    },
    [roomRow?.id, roundRow?.id]
  );

  const handleGoHome = async () => {
    if (role === 'student' && studentJoined) {
      await handleStudentLeave();
    }
    setJoinError(null);
    setRole('welcome');
  };

  // ---- RENDER ----
  if (role === 'teacher') {
    if (!teacherAuthReady) {
      return (
        <WelcomeScreen
          muted={muted}
          volume={volume}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onSelectRole={handleSelectRole}
        />
      );
    }
    if (!teacherAuthorized || !snapshot) {
      return (
        <TeacherAuthModal
          unauthorizedEmail={unauthorizedTeacherEmail}
          muted={muted}
          volume={volume}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onSuccess={loadOrCreateTeacherRoom}
          onHome={handleGoHome}
        />
      );
    }
    return (
      <TeacherDashboard
        snapshot={snapshot}
        remainingSec={remainingSec}
        muted={muted}
        volume={volume}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onUpdateSettings={handleUpdateSettings}
        onStartRound={handleStartRound}
        onEndRound={handleEndRound}
        onReplayRound={handleReplayRound}
        onCreateNewRoom={handleCreateNewRoom}
        onKickStudent={handleKickStudent}
        onSignOut={handleTeacherSignOut}
        onHome={handleGoHome}
      />
    );
  }

  if (role === 'student') {
    return (
      <StudentFlow
        initialRoomCode={initialRoomCode}
        joined={studentJoined}
        studentName={studentName}
        score={studentScore}
        correctCount={studentCorrect}
        snapshot={snapshot}
        schedule={schedule}
        claimedIds={claimedIds}
        clockOffsetMs={clockOffsetMs}
        remainingSec={remainingSec}
        joinError={joinError}
        joining={joining}
        roomLookupInfo={roomLookupInfo}
        muted={muted}
        volume={volume}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onLookupRoom={handleLookupRoom}
        onJoinRoom={handleStudentJoin}
        onLeaveRoom={handleStudentLeave}
        onClickItem={handleClickItem}
        onHome={handleGoHome}
      />
    );
  }

  return (
    <>
      <WelcomeScreen
        muted={muted}
        volume={volume}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onSelectRole={handleSelectRole}
      />
      <SupabaseSetupModal
        open={showConfigNotice}
        onClose={() => setShowConfigNotice(false)}
      />
    </>
  );
}
