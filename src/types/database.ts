import type { BoardState } from "./game";

export type PlayerSymbol = "X" | "O";
export type RoomStatus = "waiting" | "active" | "completed" | "archived" | "closed";
export type GameStatus = "waiting" | "active" | "completed" | "abandoned";
export type MatchResultType = "x_win" | "o_win" | "draw";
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
  expires_at?: string;
  room_participants?: RoomParticipant[];
  games?: Game[];
}

export interface RoomParticipant {
  id: string;
  room_id: string;
  user_id: string;
  player_symbol: PlayerSymbol;
  joined_at: string;
  profiles?: Pick<Profile, "id" | "username" | "avatar_url" | "is_guest"> | null;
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

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Profile;
        Update: Partial<Profile>;
      };
      rooms: {
        Row: Room;
        Insert: Omit<Room, "id" | "created_at" | "updated_at"> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Room>;
      };
      room_participants: {
        Row: RoomParticipant;
        Insert: Omit<RoomParticipant, "id" | "joined_at"> & { id?: string; joined_at?: string };
        Update: Partial<RoomParticipant>;
      };
      games: {
        Row: Game;
        Insert: Omit<Game, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Game>;
      };
      moves: {
        Row: Move;
        Insert: Omit<Move, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Move>;
      };
      messages: {
        Row: ChatMessage;
        Insert: Omit<ChatMessage, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<ChatMessage>;
      };
      player_statistics: {
        Row: PlayerStatistics;
        Insert: PlayerStatistics;
        Update: Partial<PlayerStatistics>;
      };
      match_results: {
        Row: MatchResult;
        Insert: Omit<MatchResult, "id" | "completed_at"> & { id?: string; completed_at?: string };
        Update: Partial<MatchResult>;
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_room: {
        Args: { p_game_type?: string };
        Returns: Json;
      };
      join_room_by_code: {
        Args: { p_room_code: string };
        Returns: Json;
      };
      make_move: {
        Args: {
          p_game_id: string;
          p_removed_cell: number | null;
          p_placed_cell: number;
        };
        Returns: Json;
      };
      start_rematch: {
        Args: { p_room_id: string };
        Returns: Json;
      };
      leave_room: {
        Args: { p_room_id: string };
        Returns: Json;
      };
      close_room: {
        Args: { p_room_id: string };
        Returns: Json;
      };
      is_room_participant: {
        Args: { p_room_id: string; p_user_id?: string };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
