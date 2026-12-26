-- =============================================================================
-- BÉ TINH MẮT – NHANH TAY | SUPABASE SCHEMA, RLS, RPC & REALTIME
-- Dán toàn bộ nội dung file này vào Supabase Dashboard → SQL Editor → Run.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

-- Danh sách tài khoản giáo viên được cấp quyền tạo và điều khiển phòng thi.
create table if not exists public.teacher_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default 'Giáo viên',
  role text not null default 'teacher' check (role in ('teacher', 'admin')),
  created_at timestamptz not null default now()
);

-- Bảng phòng thi (mỗi giáo viên tạo được nhiều phòng/lượt thi).
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[0-9]{4,6}$'),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'LOBBY' check (status in ('LOBBY', 'COUNTDOWN', 'PLAYING', 'ENDED')),
  round_number integer not null default 0 check (round_number >= 0),
  current_round_id uuid,
  duration_sec integer not null default 90 check (duration_sec in (60, 90, 120, 180)),
  object_count integer not null default 16 check (object_count between 15 and 20),
  speed text not null default 'medium' check (speed in ('slow', 'medium', 'fast')),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  countdown_ends_at timestamptz,
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bảng lượt thi đấu (chỉ lưu metadata công khai cho học sinh: seed, thời gian, cấu hình).
create table if not exists public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  seed bigint not null check (seed > 0),
  duration_sec integer not null check (duration_sec in (60, 90, 120, 180)),
  object_count integer not null check (object_count between 15 and 20),
  speed text not null check (speed in ('slow', 'medium', 'fast')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  total_targets integer not null default 0 check (total_targets >= 0),
  status text not null default 'COUNTDOWN' check (status in ('COUNTDOWN', 'PLAYING', 'ENDED')),
  countdown_ends_at timestamptz not null,
  started_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (room_id, round_number)
);

-- Bảng đáp án NỘI BỘ (không cấp quyền SELECT cho client; chỉ RPC SECURITY DEFINER được đối chiếu).
create table if not exists public.game_round_answers (
  round_id uuid primary key references public.game_rounds(id) on delete cascade,
  target_item_ids text[] not null default '{}',
  distractor_item_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Liên kết rooms.current_round_id -> game_rounds.id
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'rooms_current_round_id_fkey'
  ) then
    alter table public.rooms
      add constraint rooms_current_round_id_fkey
      foreign key (current_round_id) references public.game_rounds(id) on delete set null;
  end if;
end $$;

-- Bảng học sinh trong phòng (tối đa 25 máy: 01..25, chống trùng số máy và trùng user).
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  machine_number integer not null check (machine_number between 1 and 25),
  display_name text not null check (char_length(trim(display_name)) between 1 and 24),
  avatar_index integer not null default 0 check (avatar_index between 0 and 7),
  score integer not null default 0 check (score >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  wrong_count integer not null default 0 check (wrong_count >= 0),
  is_connected boolean not null default true,
  last_seen_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  unique (room_id, machine_number),
  unique (room_id, user_id)
);

-- Bảng ghi nhận từng lượt nháy chuột để chống cộng điểm trùng tuyệt đối.
create table if not exists public.game_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round_id uuid not null references public.game_rounds(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 40),
  is_target boolean not null,
  points_awarded integer not null check (points_awarded in (0, 10)),
  created_at timestamptz not null default now()
);

-- Chỉ cho phép tính điểm ĐÚNG đúng 1 lần duy nhất cho mỗi đồ vật của mỗi học sinh trong lượt.
create unique index if not exists idx_game_events_unique_target_hit
  on public.game_events (round_id, player_id, item_id)
  where is_target = true;

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------
create index if not exists idx_rooms_code on public.rooms (code);
create index if not exists idx_rooms_teacher on public.rooms (teacher_id);
create index if not exists idx_game_rounds_room on public.game_rounds (room_id, round_number desc);
create index if not exists idx_players_room_rank on public.players (room_id, correct_count desc, wrong_count asc, machine_number asc);
create index if not exists idx_players_user on public.players (user_id);
create index if not exists idx_game_events_round_player on public.game_events (round_id, player_id);

-- -----------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGER
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_rooms_updated_at on public.rooms;
create trigger trg_rooms_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. HELPER FUNCTIONS (SECURITY DEFINER)
-- -----------------------------------------------------------------------------
create or replace function public.sanitize_display_name(p_raw text)
returns text
language sql
immutable
as $$
  select left(
    trim(regexp_replace(coalesce(p_raw, ''), '[\x00-\x1F\x7F\s]+', ' ', 'g')),
    24
  );
$$;

create or replace function public.is_authorized_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.teacher_profiles tp
    where tp.user_id = auth.uid()
      and tp.role in ('teacher', 'admin')
  );
$$;

create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.rooms r
    where r.id = p_room_id and r.teacher_id = auth.uid()
  )
  or exists (
    select 1 from public.players p
    where p.room_id = p_room_id and p.user_id = auth.uid()
  );
$$;

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) — BẬT CHO TẤT CẢ BẢNG
-- -----------------------------------------------------------------------------
alter table public.teacher_profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.game_rounds enable row level security;
alter table public.game_round_answers enable row level security;
alter table public.players enable row level security;
alter table public.game_events enable row level security;

-- Không cấp quyền ghi trực tiếp từ client cho tất cả bảng; mọi thao tác ghi đi qua RPC bảo mật.
revoke all on public.game_round_answers from anon, authenticated;
revoke insert, update, delete on public.teacher_profiles from anon, authenticated;
revoke insert, update, delete on public.rooms from anon, authenticated;
revoke insert, update, delete on public.game_rounds from anon, authenticated;
revoke insert, update, delete on public.players from anon, authenticated;
revoke insert, update, delete on public.game_events from anon, authenticated;

-- teacher_profiles: mỗi giáo viên chỉ xem hồ sơ của chính mình
drop policy if exists "teacher_profiles_select_self" on public.teacher_profiles;
create policy "teacher_profiles_select_self"
  on public.teacher_profiles for select
  to authenticated
  using (user_id = auth.uid());

-- rooms: thành viên trong phòng (giáo viên chủ phòng hoặc học sinh đã vào phòng) mới được đọc Realtime
drop policy if exists "rooms_select_member" on public.rooms;
create policy "rooms_select_member"
  on public.rooms for select
  to authenticated
  using (public.is_room_member(id));

-- game_rounds: chỉ thành viên trong phòng được xem thông tin lượt chơi (seed/thời gian)
drop policy if exists "game_rounds_select_member" on public.game_rounds;
create policy "game_rounds_select_member"
  on public.game_rounds for select
  to authenticated
  using (public.is_room_member(room_id));

-- players: thành viên trong phòng được đọc (giáo viên đọc bảng xếp hạng, học sinh đọc danh sách phòng chờ)
drop policy if exists "players_select_member" on public.players;
create policy "players_select_member"
  on public.players for select
  to authenticated
  using (public.is_room_member(room_id));

-- game_events: học sinh chỉ xem lượt bấm của chính mình (khôi phục khi tải lại trang), giáo viên xem trong phòng của mình
drop policy if exists "game_events_select_own_or_teacher" on public.game_events;
create policy "game_events_select_own_or_teacher"
  on public.game_events for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.teacher_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 6. RPC FUNCTIONS (NGUYÊN TỬ & KIỂM TRA QUYỀN CHẶT CHẼ)
-- -----------------------------------------------------------------------------

-- Lấy giờ chuẩn máy chủ để đồng bộ bộ đếm 3-2-1 và đồng hồ giữa 25 máy
create or replace function public.get_server_time()
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select now();
$$;

-- Giáo viên tạo phòng thi mới (mã phòng 4 chữ số duy nhất)
create or replace function public.create_room(
  p_duration_sec integer default 90,
  p_object_count integer default 16,
  p_speed text default 'medium',
  p_difficulty text default 'medium'
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_room public.rooms;
  v_try integer := 0;
begin
  if v_uid is null or not public.is_authorized_teacher() then
    raise exception 'UNAUTHORIZED_TEACHER: Tài khoản chưa được cấp quyền giáo viên.';
  end if;

  if p_duration_sec not in (60, 90, 120, 180) then
    p_duration_sec := 90;
  end if;
  p_object_count := greatest(15, least(20, coalesce(p_object_count, 16)));
  if p_speed not in ('slow', 'medium', 'fast') then
    p_speed := 'medium';
  end if;
  if p_difficulty not in ('easy', 'medium', 'hard') then
    p_difficulty := 'medium';
  end if;

  loop
    v_try := v_try + 1;
    v_code := lpad((1000 + floor(random() * 9000))::int::text, 4, '0');
    exit when not exists (select 1 from public.rooms where code = v_code);
    if v_try > 150 then
      v_code := lpad((10000 + floor(random() * 90000))::int::text, 5, '0');
      exit when not exists (select 1 from public.rooms where code = v_code);
    end if;
  end loop;

  insert into public.rooms (
    code, teacher_id, status, round_number,
    duration_sec, object_count, speed, difficulty
  )
  values (
    v_code, v_uid, 'LOBBY', 1,
    p_duration_sec, p_object_count, p_speed, p_difficulty
  )
  returning * into v_room;

  return v_room;
end;
$$;

-- Giáo viên cập nhật cài đặt phòng khi đang ở phòng chờ
create or replace function public.update_room_settings(
  p_room_id uuid,
  p_duration_sec integer,
  p_object_count integer,
  p_speed text,
  p_difficulty text
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;
  if v_room.teacher_id <> auth.uid() then
    raise exception 'FORBIDDEN: Chỉ giáo viên tạo phòng mới có quyền thay đổi.';
  end if;
  if v_room.status <> 'LOBBY' then
    raise exception 'INVALID_STATE: Chỉ đổi cài đặt khi ở phòng chờ.';
  end if;

  update public.rooms
  set
    duration_sec = case when p_duration_sec in (60, 90, 120, 180) then p_duration_sec else duration_sec end,
    object_count = greatest(15, least(20, coalesce(p_object_count, object_count))),
    speed = case when p_speed in ('slow', 'medium', 'fast') then p_speed else speed end,
    difficulty = case when p_difficulty in ('easy', 'medium', 'hard') then p_difficulty else difficulty end
  where id = p_room_id
  returning * into v_room;

  return v_room;
end;
$$;

-- Giáo viên giải phóng một số máy (nếu học sinh đổi máy)
create or replace function public.kick_player(
  p_room_id uuid,
  p_machine_number integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher_id uuid;
begin
  select teacher_id into v_teacher_id from public.rooms where id = p_room_id;
  if v_teacher_id is null or v_teacher_id <> auth.uid() then
    raise exception 'FORBIDDEN';
  end if;

  delete from public.players
  where room_id = p_room_id and machine_number = p_machine_number;

  return found;
end;
$$;

-- Giáo viên bắt đầu lượt chơi mới (đồng bộ 3-2-1 theo giờ máy chủ, lưu seed & danh sách target hợp lệ)
create or replace function public.start_round(
  p_room_id uuid,
  p_seed bigint,
  p_target_item_ids text[],
  p_distractor_item_ids text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_round public.game_rounds;
  v_now timestamptz := now();
  v_countdown_end timestamptz := v_now + interval '3400 milliseconds';
  v_ends_at timestamptz;
  v_next_round_num integer;
  v_target_count integer := coalesce(array_length(p_target_item_ids, 1), 0);
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;
  if v_room.teacher_id <> auth.uid() then
    raise exception 'FORBIDDEN: Chỉ giáo viên mới có quyền bắt đầu cuộc thi.';
  end if;
  if v_room.status in ('COUNTDOWN', 'PLAYING') then
    raise exception 'ALREADY_RUNNING';
  end if;
  if p_seed is null or p_seed <= 0 then
    raise exception 'INVALID_SEED';
  end if;
  if v_target_count <= 0 or v_target_count > 500 then
    raise exception 'INVALID_SCHEDULE';
  end if;

  v_next_round_num := greatest(1, coalesce(
    (select max(round_number) + 1 from public.game_rounds where room_id = p_room_id),
    1
  ));
  v_ends_at := v_countdown_end + make_interval(secs => v_room.duration_sec);

  -- Reset điểm cho toàn bộ học sinh trong phòng trước khi bắt đầu lượt mới
  update public.players
  set score = 0, correct_count = 0, wrong_count = 0
  where room_id = p_room_id;

  insert into public.game_rounds (
    room_id, round_number, seed,
    duration_sec, object_count, speed, difficulty,
    total_targets, status, countdown_ends_at, started_at, ends_at
  )
  values (
    p_room_id, v_next_round_num, p_seed,
    v_room.duration_sec, v_room.object_count, v_room.speed, v_room.difficulty,
    v_target_count, 'COUNTDOWN', v_countdown_end, v_countdown_end, v_ends_at
  )
  returning * into v_round;

  insert into public.game_round_answers (round_id, target_item_ids, distractor_item_ids)
  values (v_round.id, p_target_item_ids, coalesce(p_distractor_item_ids, '{}'));

  update public.rooms
  set
    status = 'COUNTDOWN',
    round_number = v_next_round_num,
    current_round_id = v_round.id,
    countdown_ends_at = v_countdown_end,
    started_at = v_countdown_end,
    ends_at = v_ends_at
  where id = p_room_id
  returning * into v_room;

  return jsonb_build_object(
    'room', to_jsonb(v_room),
    'round', to_jsonb(v_round),
    'server_now', now()
  );
end;
$$;

-- Giáo viên kết thúc cuộc thi (hoặc đồng bộ khi hết giờ)
create or replace function public.end_round(p_room_id uuid)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;
  if v_room.teacher_id <> auth.uid() then
    raise exception 'FORBIDDEN: Chỉ giáo viên mới có quyền kết thúc cuộc thi.';
  end if;

  if v_room.current_round_id is not null then
    update public.game_rounds
    set status = 'ENDED', ends_at = least(ends_at, now())
    where id = v_room.current_round_id;
  end if;

  update public.rooms
  set status = 'ENDED', ends_at = least(coalesce(ends_at, now()), now())
  where id = p_room_id
  returning * into v_room;

  return v_room;
end;
$$;

-- Giáo viên mở lượt chơi lại (giữ nguyên 25 học sinh đã kết nối)
create or replace function public.replay_round(p_room_id uuid)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;
  if v_room.teacher_id <> auth.uid() then
    raise exception 'FORBIDDEN';
  end if;

  update public.players
  set score = 0, correct_count = 0, wrong_count = 0
  where room_id = p_room_id;

  update public.rooms
  set
    status = 'LOBBY',
    current_round_id = null,
    countdown_ends_at = null,
    started_at = null,
    ends_at = null
  where id = p_room_id
  returning * into v_room;

  return v_room;
end;
$$;

-- Tra cứu nhanh thông tin phòng (số học sinh hiện có / tối đa 25)
create or replace function public.lookup_room_machines(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clean_code text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
  v_room public.rooms;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select * into v_room from public.rooms where code = v_clean_code;
  if not found then
    return jsonb_build_object('found', false, 'player_count', 0, 'max_students', 25);
  end if;

  select count(*)::int into v_count
  from public.players
  where room_id = v_room.id;

  return jsonb_build_object(
    'found', true,
    'room_id', v_room.id,
    'code', v_room.code,
    'status', v_room.status,
    'player_count', v_count,
    'max_students', 25
  );
end;
$$;

-- Xóa bản join_room 3 tham số cũ (nếu đã chạy trước đó) để tránh nhầm overload
drop function if exists public.join_room(text, integer, text);

-- Học sinh (Anonymous Auth) vào phòng chỉ bằng MÃ PHÒNG (tự động cấp chỗ 1..25 và tên con vật dễ thương không trùng)
create or replace function public.join_room(
  p_code text,
  p_display_name text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_code text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
  v_name text := public.sanitize_display_name(p_display_name);
  v_room public.rooms;
  v_player public.players;
  v_existing_user public.players;
  v_next_slot integer;
  v_round public.game_rounds;
  v_claimed_ids text[] := '{}';
  v_animal_pool text[] := array[
    'Thỏ Trắng', 'Mèo Cam', 'Cún Bông', 'Vịt Vàng', 'Voi Xanh',
    'Gấu Nâu', 'Gấu Trúc', 'Cáo Nhỏ', 'Khỉ Con', 'Heo Hồng',
    'Hổ Con', 'Sư Tử', 'Ếch Xanh', 'Chim Cánh Cụt', 'Cú Mèo',
    'Gà Con', 'Cừu Bông', 'Bò Sữa', 'Gấu Koala', 'Chuột Hamster',
    'Rùa Nhỏ', 'Ong Vàng', 'Hươu Sao', 'Nhím Xù', 'Cá Heo'
  ];
  v_room_offset integer := 0;
  v_picked_idx integer := 1;
  v_candidate text;
  v_try integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED: Chưa khởi tạo phiên học sinh.';
  end if;

  select * into v_room from public.rooms where code = v_clean_code;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Mã phòng chưa đúng! Bé nhờ thầy cô kiểm tra nhé.');
  end if;

  -- Khóa dòng phòng để tránh 2 học sinh cùng lấy chung 1 chỗ trống hoặc trùng tên con vật
  perform 1 from public.rooms where id = v_room.id for update;
  v_room_offset := abs(hashtext(v_room.id::text));

  -- Kiểm tra học sinh này đã từng vào phòng chưa (tải lại trang / mất mạng -> giữ nguyên tên thú cưng & điểm)
  select * into v_existing_user
  from public.players
  where room_id = v_room.id and user_id = v_uid
  for update;

  if found then
    v_name := v_existing_user.display_name;
    -- Nếu tên cũ nằm ngoài bộ 25 con vật mới hoặc bị trùng với bạn khác trong phòng thì đổi sang con vật chưa dùng
    if not (v_name = any(v_animal_pool)) or exists (
      select 1 from public.players p
      where p.room_id = v_room.id
        and p.id <> v_existing_user.id
        and lower(p.display_name) = lower(v_name)
    ) then
      for v_try in 0..(array_length(v_animal_pool, 1) - 1) loop
        v_picked_idx := ((v_existing_user.machine_number - 1 + v_room_offset + v_try) % array_length(v_animal_pool, 1)) + 1;
        v_candidate := v_animal_pool[v_picked_idx];
        if not exists (
          select 1 from public.players p
          where p.room_id = v_room.id
            and p.id <> v_existing_user.id
            and lower(p.display_name) = lower(v_candidate)
        ) then
          v_name := v_candidate;
          exit;
        end if;
      end loop;
    end if;

    update public.players
    set
      display_name = v_name,
      is_connected = true,
      last_seen_at = now()
    where id = v_existing_user.id
    returning * into v_player;
  else
    -- Tự động chọn chỗ trống đầu tiên từ 1 đến 25
    select s.slot into v_next_slot
    from generate_series(1, 25) as s(slot)
    where not exists (
      select 1 from public.players p
      where p.room_id = v_room.id and p.machine_number = s.slot
    )
    order by s.slot
    limit 1;

    if v_next_slot is null then
      return jsonb_build_object('ok', false, 'error', 'Phòng thi đã đủ 25 bạn học sinh rồi!');
    end if;

    -- Bắt buộc chọn đúng 1 trong 25 con vật chưa bị trùng trong phòng (xáo thứ tự theo mã phòng)
    if char_length(v_name) = 0
       or not (v_name = any(v_animal_pool))
       or exists (
         select 1 from public.players p
         where p.room_id = v_room.id and lower(p.display_name) = lower(v_name)
       ) then
      v_name := v_animal_pool[((v_next_slot - 1 + v_room_offset) % array_length(v_animal_pool, 1)) + 1];
      for v_try in 0..(array_length(v_animal_pool, 1) - 1) loop
        v_picked_idx := ((v_next_slot - 1 + v_room_offset + v_try) % array_length(v_animal_pool, 1)) + 1;
        v_candidate := v_animal_pool[v_picked_idx];
        if not exists (
          select 1 from public.players p
          where p.room_id = v_room.id and lower(p.display_name) = lower(v_candidate)
        ) then
          v_name := v_candidate;
          exit;
        end if;
      end loop;
    end if;

    insert into public.players (
      room_id, user_id, machine_number, display_name, avatar_index, is_connected
    )
    values (
      v_room.id, v_uid, v_next_slot, v_name, (v_next_slot - 1) % 8, true
    )
    returning * into v_player;
  end if;

  if v_room.current_round_id is not null then
    select * into v_round from public.game_rounds where id = v_room.current_round_id;
    select coalesce(array_agg(item_id), '{}')
    into v_claimed_ids
    from public.game_events
    where round_id = v_room.current_round_id
      and player_id = v_player.id
      and is_target = true;
  end if;

  return jsonb_build_object(
    'ok', true,
    'room', to_jsonb(v_room),
    'player', to_jsonb(v_player),
    'round', case when v_round.id is not null then to_jsonb(v_round) else null end,
    'claimed_ids', to_jsonb(v_claimed_ids),
    'server_now', now()
  );
end;
$$;

-- Đồng bộ lại phiên chơi khi học sinh tải lại trang
create or replace function public.sync_student_session(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms;
  v_player public.players;
  v_round public.game_rounds;
  v_claimed_ids text[] := '{}';
begin
  if v_uid is null then
    return jsonb_build_object('ok', false);
  end if;

  select * into v_room from public.rooms where id = p_room_id;
  if not found then
    return jsonb_build_object('ok', false);
  end if;

  select * into v_player
  from public.players
  where room_id = p_room_id and user_id = v_uid;

  if not found then
    return jsonb_build_object('ok', false);
  end if;

  update public.players
  set is_connected = true, last_seen_at = now()
  where id = v_player.id;

  if v_room.current_round_id is not null then
    select * into v_round from public.game_rounds where id = v_room.current_round_id;
    select coalesce(array_agg(item_id), '{}')
    into v_claimed_ids
    from public.game_events
    where round_id = v_room.current_round_id
      and player_id = v_player.id
      and is_target = true;
  end if;

  return jsonb_build_object(
    'ok', true,
    'room', to_jsonb(v_room),
    'player', to_jsonb(v_player),
    'round', case when v_round.id is not null then to_jsonb(v_round) else null end,
    'claimed_ids', to_jsonb(v_claimed_ids),
    'server_now', now()
  );
end;
$$;

-- Học sinh rời phòng / đổi số máy
create or replace function public.leave_room(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room_status text;
begin
  if v_uid is null then
    return false;
  end if;

  select status into v_room_status from public.rooms where id = p_room_id;
  if not found then
    return false;
  end if;

  if v_room_status = 'LOBBY' then
    delete from public.players where room_id = p_room_id and user_id = v_uid;
  else
    update public.players
    set is_connected = false, last_seen_at = now()
    where room_id = p_room_id and user_id = v_uid;
  end if;

  return true;
end;
$$;

-- RPC NGUYÊN TỬ XÁC THỰC LƯỢT NHÁY CHUỘT & CẬP NHẬT ĐIỂM
-- Máy chủ tự đối chiếu item_id với bảng nội bộ game_round_answers (không tin dữ liệu client!).
create or replace function public.submit_click_event(
  p_room_id uuid,
  p_round_id uuid,
  p_item_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_player public.players;
  v_round public.game_rounds;
  v_answers public.game_round_answers;
  v_now timestamptz := now();
  v_is_target boolean := false;
  v_is_distractor boolean := false;
  v_inserted_id uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select * into v_player
  from public.players
  where room_id = p_room_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('accepted', false, 'points_awarded', 0);
  end if;

  select * into v_round
  from public.game_rounds
  where id = p_round_id and room_id = p_room_id;

  select * into v_answers
  from public.game_round_answers
  where round_id = p_round_id;

  if v_round.id is null or v_answers.round_id is null or v_round.status = 'ENDED' then
    return jsonb_build_object(
      'accepted', false,
      'is_target', false,
      'points_awarded', 0,
      'new_score', v_player.score,
      'correct_count', v_player.correct_count,
      'wrong_count', v_player.wrong_count
    );
  end if;

  -- Chỉ cho phép tính điểm trong khung giờ thi đấu của máy chủ (kèm dung sai mạng nhỏ)
  if v_now < (v_round.started_at - interval '800 milliseconds')
     or v_now > (v_round.ends_at + interval '1500 milliseconds') then
    return jsonb_build_object(
      'accepted', false,
      'is_target', false,
      'points_awarded', 0,
      'new_score', v_player.score,
      'correct_count', v_player.correct_count,
      'wrong_count', v_player.wrong_count
    );
  end if;

  v_is_target := p_item_id = any(v_answers.target_item_ids);
  if not v_is_target then
    v_is_distractor := p_item_id = any(v_answers.distractor_item_ids);
    if not v_is_distractor then
      -- Mã đồ vật không hợp lệ / không thuộc lịch trình lượt thi
      return jsonb_build_object(
        'accepted', false,
        'is_target', false,
        'points_awarded', 0,
        'new_score', v_player.score,
        'correct_count', v_player.correct_count,
        'wrong_count', v_player.wrong_count
      );
    end if;
  end if;

  if v_is_target then
    -- Chống nháy lặp cùng một đồ vật bằng UNIQUE INDEX nguyên tử
    insert into public.game_events (
      room_id, round_id, player_id, user_id, item_id, is_target, points_awarded
    )
    values (
      p_room_id, p_round_id, v_player.id, v_uid, p_item_id, true, 10
    )
    on conflict (round_id, player_id, item_id) where is_target = true
    do nothing
    returning id into v_inserted_id;

    if v_inserted_id is null then
      return jsonb_build_object(
        'accepted', false,
        'duplicate', true,
        'is_target', true,
        'points_awarded', 0,
        'new_score', v_player.score,
        'correct_count', v_player.correct_count,
        'wrong_count', v_player.wrong_count
      );
    end if;

    update public.players
    set
      score = score + 10,
      correct_count = correct_count + 1,
      is_connected = true,
      last_seen_at = v_now
    where id = v_player.id
    returning * into v_player;

    return jsonb_build_object(
      'accepted', true,
      'duplicate', false,
      'is_target', true,
      'points_awarded', 10,
      'new_score', v_player.score,
      'correct_count', v_player.correct_count,
      'wrong_count', v_player.wrong_count
    );
  else
    -- Bấm sai: không cộng điểm, không trừ điểm; chỉ tăng wrong_count để xét tiêu chí phụ khi bằng điểm
    insert into public.game_events (
      room_id, round_id, player_id, user_id, item_id, is_target, points_awarded
    )
    values (
      p_room_id, p_round_id, v_player.id, v_uid, p_item_id, false, 0
    );

    update public.players
    set
      wrong_count = wrong_count + 1,
      is_connected = true,
      last_seen_at = v_now
    where id = v_player.id
    returning * into v_player;

    return jsonb_build_object(
      'accepted', true,
      'duplicate', false,
      'is_target', false,
      'points_awarded', 0,
      'new_score', v_player.score,
      'correct_count', v_player.correct_count,
      'wrong_count', v_player.wrong_count
    );
  end if;
end;
$$;

-- Cấp quyền thực thi RPC cho người dùng đã xác thực (cả giáo viên và học sinh Anonymous Auth)
revoke all on function public.create_room(integer, integer, text, text) from public, anon;
revoke all on function public.update_room_settings(uuid, integer, integer, text, text) from public, anon;
revoke all on function public.kick_player(uuid, integer) from public, anon;
revoke all on function public.start_round(uuid, bigint, text[], text[]) from public, anon;
revoke all on function public.end_round(uuid) from public, anon;
revoke all on function public.replay_round(uuid) from public, anon;

grant execute on function public.get_server_time() to authenticated;
grant execute on function public.is_authorized_teacher() to authenticated;
grant execute on function public.create_room(integer, integer, text, text) to authenticated;
grant execute on function public.update_room_settings(uuid, integer, integer, text, text) to authenticated;
grant execute on function public.kick_player(uuid, integer) to authenticated;
grant execute on function public.start_round(uuid, bigint, text[], text[]) to authenticated;
grant execute on function public.end_round(uuid) to authenticated;
grant execute on function public.replay_round(uuid) to authenticated;
grant execute on function public.lookup_room_machines(text) to authenticated;
grant execute on function public.join_room(text, text) to authenticated;
grant execute on function public.sync_student_session(uuid) to authenticated;
grant execute on function public.leave_room(uuid) to authenticated;
grant execute on function public.submit_click_event(uuid, uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 7. SUPABASE REALTIME PUBLICATION (Tối ưu gói Free Plan!)
-- Chỉ bật Realtime cho rooms và players. KHÔNG bật cho game_events/game_rounds.
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'players'
  ) then
    alter publication supabase_realtime add table public.players;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 8. CẤP QUYỀN GIÁO VIÊN ĐẦU TIÊN (SỬA EMAIL RỒI CHẠY RIÊNG SAU KHI TẠO USER)
-- -----------------------------------------------------------------------------
-- Bước A: Vào Supabase Dashboard → Authentication → Users → Add User (tạo email/mật khẩu giáo viên).
-- Bước B: Bỏ dấu "--" ở 4 dòng dưới, thay email đúng của bạn rồi bấm Run:
--
-- insert into public.teacher_profiles (user_id, email, display_name, role)
-- select id, email, 'Giáo viên Tin học', 'teacher'
-- from auth.users
-- where email = 'giaovien@truong.edu.vn'
-- on conflict (user_id) do nothing;
