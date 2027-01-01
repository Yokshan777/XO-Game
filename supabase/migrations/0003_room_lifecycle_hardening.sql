-- Phase 5+: Room Lifecycle Hardening (Closed/Expired States, Leave/Close RPCs, Stale Cleanup)

-- 1. Allow 'closed' status and add expires_at on rooms
alter table public.rooms
  drop constraint if exists rooms_status_check;

alter table public.rooms
  add constraint rooms_status_check
  check (status in ('waiting', 'active', 'completed', 'archived', 'closed'));

alter table public.rooms
  add column if not exists expires_at timestamptz not null default (now() + interval '24 hours');

create index if not exists rooms_status_expires_idx
  on public.rooms (status, expires_at)
  where status = 'waiting';

-- 2. Update create_room to clean up expired waiting rooms and set expires_at
create or replace function public.create_room(p_game_type text default 'xo_three_mark')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_room public.rooms;
  v_game public.games;
  v_attempt int := 0;
  v_i int;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Close stale waiting rooms that have expired
  update public.rooms
  set status = 'closed',
      updated_at = now()
  where status = 'waiting'
    and expires_at < now();

  -- Ensure profile exists
  insert into public.profiles (id, username, is_guest)
  values (v_user_id, 'Player-' || substr(v_user_id::text, 1, 6), false)
  on conflict (id) do nothing;

  loop
    v_attempt := v_attempt + 1;
    v_code := '';
    for v_i in 1..6 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;

    begin
      insert into public.rooms (room_code, game_type, status, created_by, expires_at)
      values (
        v_code,
        coalesce(nullif(p_game_type, ''), 'xo_three_mark'),
        'waiting',
        v_user_id,
        now() + interval '24 hours'
      )
      returning * into v_room;
      exit;
    exception when unique_violation then
      if v_attempt >= 8 then
        raise exception 'Could not generate a unique room code';
      end if;
    end;
  end loop;

  insert into public.room_participants (room_id, user_id, player_symbol)
  values (v_room.id, v_user_id, 'X');

  insert into public.games (room_id, board_state, current_turn, game_status, move_count)
  values (
    v_room.id,
    '[null,null,null,null,null,null,null,null,null]'::jsonb,
    'X',
    'waiting',
    0
  )
  returning * into v_game;

  return jsonb_build_object(
    'room', to_jsonb(v_room),
    'game', to_jsonb(v_game)
  );
end;
$$;

-- 3. Hardened join_room_by_code with explicit checks for expired/closed/full/duplicate
create or replace function public.join_room_by_code(p_room_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_room_code, '')));
  v_room public.rooms;
  v_existing public.room_participants;
  v_count int;
  v_symbol text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if length(v_code) <> 6 then
    raise exception 'Please enter a valid 6-character room code';
  end if;

  select * into v_room
  from public.rooms
  where room_code = v_code
  for update;

  if not found then
    raise exception 'Room not found. Check the code and try again.';
  end if;

  -- Ensure profile exists
  insert into public.profiles (id, username, is_guest)
  values (v_user_id, 'Player-' || substr(v_user_id::text, 1, 6), false)
  on conflict (id) do nothing;

  -- Allow existing participant to reconnect unless room is closed
  select * into v_existing
  from public.room_participants
  where room_id = v_room.id and user_id = v_user_id;

  if found then
    if v_room.status = 'closed' then
      raise exception 'This room has been closed.';
    end if;
    return jsonb_build_object(
      'room_id', v_room.id,
      'room_code', v_room.room_code,
      'player_symbol', v_existing.player_symbol,
      'already_joined', true
    );
  end if;

  if v_room.status = 'closed' or v_room.status = 'archived' then
    raise exception 'This room has been closed.';
  end if;

  if v_room.status = 'waiting' and v_room.expires_at < now() then
    update public.rooms
    set status = 'closed', updated_at = now()
    where id = v_room.id;
    raise exception 'This room has expired.';
  end if;

  if v_room.status <> 'waiting' then
    raise exception 'This room is no longer accepting new players.';
  end if;

  select count(*) into v_count
  from public.room_participants
  where room_id = v_room.id;

  if v_count >= 2 then
    raise exception 'Room is full (maximum 2 players).';
  end if;

  v_symbol := case when v_count = 0 then 'X' else 'O' end;

  insert into public.room_participants (room_id, user_id, player_symbol)
  values (v_room.id, v_user_id, v_symbol);

  if v_count + 1 = 2 then
    update public.rooms
    set status = 'active', updated_at = now()
    where id = v_room.id;

    update public.games
    set game_status = 'active'
    where room_id = v_room.id and game_status = 'waiting';
  end if;

  return jsonb_build_object(
    'room_id', v_room.id,
    'room_code', v_room.room_code,
    'player_symbol', v_symbol,
    'already_joined', false
  );
end;
$$;

-- 4. Leave room RPC
create or replace function public.leave_room(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_room public.rooms;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if not public.is_room_participant(p_room_id, v_user_id) then
    raise exception 'Not a participant in this room';
  end if;

  if v_room.status in ('waiting', 'active') then
    update public.rooms
    set status = 'closed', updated_at = now()
    where id = p_room_id;

    update public.games
    set game_status = 'abandoned'
    where room_id = p_room_id and game_status in ('waiting', 'active');
  end if;

  return jsonb_build_object('room_id', p_room_id, 'status', 'closed');
end;
$$;

-- 5. Close room RPC
create or replace function public.close_room(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_room public.rooms;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if not public.is_room_participant(p_room_id, v_user_id) then
    raise exception 'Not a participant in this room';
  end if;

  update public.rooms
  set status = 'closed', updated_at = now()
  where id = p_room_id;

  update public.games
  set game_status = 'abandoned'
  where room_id = p_room_id and game_status in ('waiting', 'active');

  return jsonb_build_object('room_id', p_room_id, 'status', 'closed');
end;
$$;

grant execute on function public.create_room(text) to authenticated;
grant execute on function public.join_room_by_code(text) to authenticated;
grant execute on function public.leave_room(uuid) to authenticated;
grant execute on function public.close_room(uuid) to authenticated;

notify pgrst, 'reload schema';
