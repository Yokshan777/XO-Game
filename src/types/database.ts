import type { BoardState, GameStatus, MatchResultType, PlayerSymbol } from "./game";

export type RoomStatus = "waiting" | "active" | "completed" | "archived";

/** Identifier for supported mini-games (extensible for future games). */
export type GameType = "xo_three_mark";

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  is_guest: boolean;
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: string;
  room_code: string;
  game_type: GameType;
  status: RoomStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface RoomParticipant {
  id: string;
  room_id: string;
  user_id: string;
  player_symbol: PlayerSymbol;
  joined_at: string;
}

export interface Game {
  id: string;
  room_id: string;
  board_state: BoardState;
  current_turn: PlayerSymbol;
  game_status: GameStatus;
  winner: PlayerSymbol | null;
  move_count: number;
  created_at: string;
  completed_at: string | null;
}

export interface Move {
  id: string;
  game_id: string;
  player_id: string;
  move_number: number;
  removed_cell: number | null;
  placed_cell: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

export interface PlayerStatistics {
  user_id: string;
  wins: number;
  losses: number;
  draws: number;
  total_games: number;
  updated_at: string;
}

export interface MatchResult {
  id: string;
  game_id: string;
  winner_id: string | null;
  player_x_id: string | null;
  player_o_id: string | null;
  result_type: MatchResultType;
  completed_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  avatar_url: string | null;
  wins: number;
  losses: number;
  draws: number;
  total_games: number;
  win_percentage: number;
  rank: number;
}
