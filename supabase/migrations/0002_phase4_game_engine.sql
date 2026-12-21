-- Phase 4: Server-side atomic game engine, RLS recursion fix, and room RPCs

-- ============================================
-- 1. Fix default board_state to 9 nulls
-- ============================================
alter table games
  alter column board_state set default '[null,null,null,null,null,null,null,null,null]'::jsonb;

-- ============================================
-- 2. Auto-create profile when auth user is created
-- ============================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_is_guest boolean;
begin
  v_is_guest := coalesce(new.is_anonymous, false);
  v_username := nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), '');
  if v_username is null then
    v_username := case
      when v_is_guest then 'Guest-' || substr(new.id::text, 1, 6)
      else 'Player-' || substr(new.id::text, 1, 6)
    end;
  end if;

  insert into public.profiles (id, username, is_guest)
  values (new.id, v_username, v_is_guest)
  on conflict (id) do update
    set username = excluded.username,
        is_guest = excluded.is_guest,
        updated_at = now();

  if not v_is_guest then
    insert into public.player_statistics (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================
-- 3. Helper to check room membership without RLS recursion
-- ============================================
create or replace function public.is_room_participant(p_room_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.room_participants rp
    where rp.room_id = p_room_id
      and rp.user_id = p_user_id
  );
$$;

-- Drop recursive/over-permissive policies from 0001_initial.sql
drop policy if exists "Room participants can view rooms" on rooms;
drop policy if exists "Room participants can view participants" on room_participants;
drop policy if exists "Room participants can view games" on games;
drop policy if exists "Room participants can view moves" on moves;
drop policy if exists "Room participants can view messages" on messages;
drop policy if exists "Room participants can insert messages" on messages;
drop policy if exists "Users can insert own statistics" on player_statistics;
drop policy if exists "Users can insert own match results" on match_results;

-- Recreate safe, non-recursive RLS policies
create policy "Users can view waiting or participated rooms"
  on rooms for select
  to authenticated
  using (
    status = 'waiting'
    or public.is_room_participant(id, (select auth.uid()))
  );

create policy "Room participants can view participants"
  on room_participants for select
  to authenticated
  using (
    public.is_room_participant(room_id, (select auth.uid()))
  );

create policy "Room participants can view games"
  on games for select
  to authenticated
  using (
    public.is_room_participant(room_id, (select auth.uid()))
  );

create policy "Room participants can view moves"
  on moves for select
  to authenticated
  using (
    exists (
      select 1 from public.games g
      where g.id = moves.game_id
        and public.is_room_participant(g.room_id, (select auth.uid()))
    )
  );

create policy "Room participants can view messages"
  on messages for select
  to authenticated
  using (
    public.is_room_participant(room_id, (select auth.uid()))
  );

create policy "Room participants can insert messages"
  on messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_room_participant(room_id, (select auth.uid()))
  );

-- ============================================
-- 4. Atomic Room Creation & Joining RPCs
-- ============================================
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

  -- Ensure profile exists (e.g. if user existed before trigger)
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
      insert into public.rooms (room_code, game_type, status, created_by)
      values (v_code, coalesce(nullif(p_game_type, ''), 'xo_three_mark'), 'waiting', v_user_id)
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

  if v_code = '' then
    raise exception 'Room code is required';
  end if;

  select * into v_room
  from public.rooms
  where room_code = v_code
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  select * into v_existing
  from public.room_participants
  where room_id = v_room.id and user_id = v_user_id;

  if found then
    return to_jsonb(v_room);
  end if;

  select count(*) into v_count
  from public.room_participants
  where room_id = v_room.id;

  if v_count >= 2 then
    raise exception 'Room is full';
  end if;

  if v_room.status <> 'waiting' then
    raise exception 'Room is not accepting new players';
  end if;

  -- Assign unused symbol (O if X is taken, else X)
  if exists (select 1 from public.room_participants where room_id = v_room.id and player_symbol = 'X') then
    v_symbol := 'O';
  else
    v_symbol := 'X';
  end if;

  insert into public.room_participants (room_id, user_id, player_symbol)
  values (v_room.id, v_user_id, v_symbol);

  if v_count + 1 = 2 then
    update public.rooms
    set status = 'active', updated_at = now()
    where id = v_room.id
    returning * into v_room;

    update public.games
    set game_status = 'active'
    where room_id = v_room.id and game_status = 'waiting';
  end if;

  return to_jsonb(v_room);
end;
$$;

-- ============================================
-- 5. Authoritative Atomic Three-Mark Move RPC
-- ============================================
create or replace function public.make_move(
  p_game_id uuid,
  p_removed_cell integer,
  p_placed_cell integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_game public.games;
  v_symbol text;
  v_board text[];
  v_i int;
  v_my_marks int := 0;
  v_next_move_num int;
  v_winner text := null;
  v_next_turn text;
  v_win_lines int[][] := array[
    array[1,2,3], array[4,5,6], array[7,8,9],
    array[1,4,7], array[2,5,8], array[3,6,9],
    array[1,5,9], array[3,5,7]
  ];
  v_line int[];
  v_new_board jsonb;
  v_player_x_id uuid;
  v_player_o_id uuid;
  v_winner_id uuid;
  v_loser_id uuid;
  v_winner_is_guest boolean;
  v_loser_is_guest boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Lock game row to prevent simultaneous conflicting moves
  select * into v_game
  from public.games
  where id = p_game_id
  for update;

  if not found then
    raise exception 'Game not found';
  end if;

  if v_game.game_status <> 'active' then
    raise exception 'Game is not active';
  end if;

  -- Verify participant and symbol
  select rp.player_symbol into v_symbol
  from public.room_participants rp
  where rp.room_id = v_game.room_id
    and rp.user_id = v_user_id;

  if not found then
    raise exception 'You are not a participant in this room';
  end if;

  if v_game.current_turn <> v_symbol then
    raise exception 'Not your turn';
  end if;

  if p_placed_cell is null or p_placed_cell < 0 or p_placed_cell > 8 then
    raise exception 'Invalid target cell';
  end if;

  -- Parse 9-cell board (1-indexed in PL/pgSQL)
  v_board := array_fill(null::text, array[9]);
  if jsonb_typeof(v_game.board_state) = 'array' then
    for v_i in 0..8 loop
      if v_i < jsonb_array_length(v_game.board_state) then
        v_board[v_i + 1] := nullif(v_game.board_state ->> v_i, '');
      end if;
    end loop;
  end if;

  -- Count player's active marks
  for v_i in 1..9 loop
    if v_board[v_i] = v_symbol then
      v_my_marks := v_my_marks + 1;
    end if;
  end loop;

  -- Validate three-mark rules
  if v_my_marks < 3 then
    if p_removed_cell is not null then
      raise exception 'Cannot remove a mark before placing three marks';
    end if;
    if v_board[p_placed_cell + 1] is not null then
      raise exception 'Target cell is already occupied';
    end if;
  else
    if p_removed_cell is null or p_removed_cell < 0 or p_removed_cell > 8 then
      raise exception 'Must select one of your three marks to move';
    end if;
    if p_removed_cell = p_placed_cell then
      raise exception 'Cannot move a mark to the same cell';
    end if;
    if v_board[p_removed_cell + 1] is distinct from v_symbol then
      raise exception 'You can only move your own marks';
    end if;
    if v_board[p_placed_cell + 1] is not null then
      raise exception 'Target cell is already occupied';
    end if;
    -- Remove old mark
    v_board[p_removed_cell + 1] := null;
  end if;

  -- Place new mark
  v_board[p_placed_cell + 1] := v_symbol;
  v_new_board := to_jsonb(v_board);
  v_next_move_num := v_game.move_count + 1;

  -- Record atomic move
  insert into public.moves (game_id, player_id, move_number, removed_cell, placed_cell)
  values (p_game_id, v_user_id, v_next_move_num, p_removed_cell, p_placed_cell);

  -- Evaluate winning lines
  foreach v_line slice 1 in array v_win_lines loop
    if v_board[v_line[1]] = v_symbol
       and v_board[v_line[2]] = v_symbol
       and v_board[v_line[3]] = v_symbol then
      v_winner := v_symbol;
      exit;
    end if;
  end loop;

  if v_winner is not null then
    update public.games
    set board_state = v_new_board,
        move_count = v_next_move_num,
        game_status = 'completed',
        winner = v_winner,
        completed_at = now()
    where id = p_game_id
    returning * into v_game;

    update public.rooms
    set status = 'completed', updated_at = now()
    where id = v_game.room_id;

    select user_id into v_player_x_id
    from public.room_participants
    where room_id = v_game.room_id and player_symbol = 'X';

    select user_id into v_player_o_id
    from public.room_participants
    where room_id = v_game.room_id and player_symbol = 'O';

    v_winner_id := case when v_winner = 'X' then v_player_x_id else v_player_o_id end;
    v_loser_id := case when v_winner = 'X' then v_player_o_id else v_player_x_id end;

    insert into public.match_results (game_id, winner_id, player_x_id, player_o_id, result_type)
    values (
      p_game_id,
      v_winner_id,
      v_player_x_id,
      v_player_o_id,
      case when v_winner = 'X' then 'x_win' else 'o_win' end
    )
    on conflict (game_id) do nothing;

    -- Update statistics for registered (non-guest) players only
    if v_winner_id is not null then
      select is_guest into v_winner_is_guest from public.profiles where id = v_winner_id;
      if coalesce(v_winner_is_guest, true) = false then
        insert into public.player_statistics (user_id, wins, losses, draws, total_games)
        values (v_winner_id, 1, 0, 0, 1)
        on conflict (user_id) do update
          set wins = player_statistics.wins + 1,
              total_games = player_statistics.total_games + 1,
              updated_at = now();
      end if;
    end if;

    if v_loser_id is not null then
      select is_guest into v_loser_is_guest from public.profiles where id = v_loser_id;
      if coalesce(v_loser_is_guest, true) = false then
        insert into public.player_statistics (user_id, wins, losses, draws, total_games)
        values (v_loser_id, 0, 1, 0, 1)
        on conflict (user_id) do update
          set losses = player_statistics.losses + 1,
              total_games = player_statistics.total_games + 1,
              updated_at = now();
      end if;
    end if;
  else
    v_next_turn := case when v_symbol = 'X' then 'O' else 'X' end;
    update public.games
    set board_state = v_new_board,
        current_turn = v_next_turn,
        move_count = v_next_move_num
    where id = p_game_id
    returning * into v_game;
  end if;

  return to_jsonb(v_game);
end;
$$;

-- ============================================
-- 6. Rematch RPC for persistent rooms
-- ============================================
create or replace function public.start_rematch(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_game public.games;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_room_participant(p_room_id, v_user_id) then
    raise exception 'Not a participant in this room';
  end if;

  -- Do not create a second active game if one already exists
  select * into v_game
  from public.games
  where room_id = p_room_id and game_status = 'active'
  order by created_at desc
  limit 1;

  if found then
    return to_jsonb(v_game);
  end if;

  insert into public.games (room_id, board_state, current_turn, game_status, move_count)
  values (
    p_room_id,
    '[null,null,null,null,null,null,null,null,null]'::jsonb,
    'X',
    'active',
    0
  )
  returning * into v_game;

  update public.rooms
  set status = 'active', updated_at = now()
  where id = p_room_id;

  return to_jsonb(v_game);
end;
$$;

-- Grant execute permissions to authenticated users
grant execute on function public.is_room_participant(uuid, uuid) to authenticated;
grant execute on function public.create_room(text) to authenticated;
grant execute on function public.join_room_by_code(text) to authenticated;
grant execute on function public.make_move(uuid, integer, integer) to authenticated;
grant execute on function public.start_rematch(uuid) to authenticated;
