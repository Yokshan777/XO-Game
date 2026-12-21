-- Enable extensions
create extension if not exists pgcrypto;

-- Enable Realtime for tables we subscribe to
alter publication supabase_realtime add table profiles;
alter publication supabase_realtime add table rooms;
alter publication supabase_realtime add table room_participants;
alter publication supabase_realtime add table games;
alter publication supabase_realtime add table moves;
alter publication supabase_realtime add table messages;

-- ============================================
-- profiles
-- ============================================
create table profiles (
  id uuid references auth.users not null primary key,
  username text not null,
  avatar_url text,
  is_guest boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_username_idx on profiles (username);
create index profiles_is_guest_idx on profiles (is_guest);

-- ============================================
-- rooms
-- ============================================
create table rooms (
  id uuid default gen_random_uuid() primary key,
  room_code text not null unique,
  game_type text not null default 'xo_three_mark',
  status text not null default 'waiting', -- waiting | active | completed | archived
  created_by uuid references profiles(id) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index rooms_room_code_idx on rooms (room_code);
create index rooms_status_idx on rooms (status);
create index rooms_created_by_idx on rooms (created_by);

-- ============================================
-- room_participants
-- ============================================
create table room_participants (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references rooms(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  player_symbol text not null check (player_symbol in ('X', 'O')), -- 'X' | 'O'
  joined_at timestamptz not null default now(),
  unique (room_id, user_id),
  unique (room_id, player_symbol)
);

create index room_participants_room_id_idx on room_participants (room_id);
create index room_participants_user_id_idx on room_participants (user_id);

-- ============================================
-- games
-- ============================================
create table games (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references rooms(id) on delete cascade not null,
  board_state jsonb not null default '[]'::jsonb, -- 9-cell row-major array
  current_turn text not null default 'X' check (current_turn in ('X', 'O')),
  game_status text not null default 'active', -- waiting | active | completed | abandoned
  winner text check (winner in ('X', 'O')),
  move_count integer not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index games_room_id_idx on games (room_id);

-- ============================================
-- moves
-- ============================================
create table moves (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references games(id) on delete cascade not null,
  player_id uuid references profiles(id) on delete cascade not null,
  move_number integer not null,
  removed_cell integer, -- null on placement-only moves
  placed_cell integer not null check (placed_cell >= 0 and placed_cell <= 8),
  created_at timestamptz not null default now()
);

create index moves_game_id_idx on moves (game_id);
create index moves_player_id_idx on moves (player_id);

-- ============================================
-- messages
-- ============================================
create table messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references rooms(id) on delete cascade not null,
  sender_id uuid references profiles(id) on delete cascade not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index messages_room_id_idx on messages (room_id);
create index messages_created_at_idx on messages (created_at);

-- ============================================
-- player_statistics
-- ============================================
create table player_statistics (
  user_id uuid references profiles(id) on delete cascade primary key,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  total_games integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ============================================
-- match_results
-- ============================================
create table match_results (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references games(id) on delete cascade not null unique,
  winner_id uuid references profiles(id),
  player_x_id uuid references profiles(id),
  player_o_id uuid references profiles(id),
  result_type text not null check (result_type in ('x_win', 'o_win', 'draw')),
  completed_at timestamptz not null default now()
);

create index match_results_game_id_idx on match_results (game_id);
create index match_results_result_type_idx on match_results (result_type);

-- ============================================
-- Row Level Security
-- ============================================

alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_participants enable row level security;
alter table games enable row level security;
alter table moves enable row level security;
alter table messages enable row level security;
alter table player_statistics enable row level security;
alter table match_results enable row level security;

-- profiles: public read, owner write
create policy "Profiles are viewable by everyone"
  on profiles for select
  using (true);

create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on profiles for insert
  with check (auth.uid() = id);

-- rooms: participants can read; creator can write
create policy "Room participants can view rooms"
  on rooms for select
  using (
    exists (
      select 1 from room_participants rp
      where rp.room_id = rooms.id and rp.user_id = auth.uid()
    )
  );

create policy "Authenticated users can create rooms"
  on rooms for insert
  with check (auth.uid() = created_by);

create policy "Room creator can update room"
  on rooms for update
  using (auth.uid() = created_by);

-- room_participants: participants can read; creator/joiner can insert
create policy "Room participants can view participants"
  on room_participants for select
  using (
    exists (
      select 1 from room_participants rp2
      where rp2.room_id = room_participants.room_id and rp2.user_id = auth.uid()
    )
  );

create policy "Users can join rooms"
  on room_participants for insert
  with check (auth.uid() = user_id);

-- games: participants of the room can read
create policy "Room participants can view games"
  on games for select
  using (
    exists (
      select 1 from room_participants rp
      where rp.room_id = games.room_id and rp.user_id = auth.uid()
    )
  );

-- moves: participants of the room can read; only game players can insert
create policy "Room participants can view moves"
  on moves for select
  using (
    exists (
      select 1 from room_participants rp
      join games g on g.id = moves.game_id
      where g.room_id = rp.room_id and rp.user_id = auth.uid()
    )
  );

-- messages: participants of the room can read/write
create policy "Room participants can view messages"
  on messages for select
  using (
    exists (
      select 1 from room_participants rp
      where rp.room_id = messages.room_id and rp.user_id = auth.uid()
    )
  );

create policy "Room participants can insert messages"
  on messages for insert
  with check (
    exists (
      select 1 from room_participants rp
      where rp.room_id = messages.room_id and rp.user_id = auth.uid()
    )
  );

-- player_statistics: public read, owner/system write
create policy "Player statistics are viewable by everyone"
  on player_statistics for select
  using (true);

create policy "Users can insert own statistics"
  on player_statistics for insert
  with check (auth.uid() = user_id);

-- match_results: public read, owner write
create policy "Match results are viewable by everyone"
  on match_results for select
  using (true);

create policy "Users can insert own match results"
  on match_results for insert
  with check (
    winner_id is null or auth.uid() = winner_id or
    player_x_id is null or auth.uid() = player_x_id or
    player_o_id is null or auth.uid() = player_o_id
  );

-- ============================================
-- Helper: updated_at trigger
-- ============================================
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on profiles
  for each row
  execute function update_updated_at_column();

create trigger rooms_updated_at
  before update on rooms
  for each row
  execute function update_updated_at_column();

create trigger player_statistics_updated_at
  before update on player_statistics
  for each row
  execute function update_updated_at_column();
