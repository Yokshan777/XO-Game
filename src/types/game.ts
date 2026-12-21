export type PlayerSymbol = "X" | "O";

export type CellValue = PlayerSymbol | null;

/** Fixed 9-cell 3x3 board in row-major order (indices 0..8). */
export type BoardState = [
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
];

export type GameStatus = "waiting" | "active" | "completed" | "abandoned";

export type MatchResultType = "x_win" | "o_win" | "draw";

export interface GameConfig {
  /** Maximum active marks per player on the board. */
  maxMarksPerPlayer: number;
  /** Number of cells in a row/column/diagonal. */
  gridSize: number;
  /** Winning line indices (configurable for future variants). */
  winningLines: readonly (readonly number[])[];
}

export interface MovePayload {
  gameId: string;
  removedCell: number | null;
  placedCell: number;
}

export interface GameEvaluation {
  winner: PlayerSymbol | null;
  winningLine: readonly number[] | null;
  isComplete: boolean;
}
