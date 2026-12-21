import type {
  BoardState,
  CellValue,
  GameConfig,
  GameEvaluation,
  MatchResultType,
  PlayerSymbol,
} from "../../types/game";

export type { PlayerSymbol, BoardState, CellValue };

export const DEFAULT_GAME_CONFIG: GameConfig = {
  maxMarksPerPlayer: 3,
  gridSize: 3,
  winningLines: [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ],
};

export function emptyBoard(): BoardState {
  return [
    null, null, null,
    null, null, null,
    null, null, null,
  ];
}

/**
 * Normalize raw board_state (e.g. from Postgres JSONB) into a fixed 9-cell BoardState.
 */
export function normalizeBoard(raw: unknown): BoardState {
  const board = emptyBoard();
  if (!Array.isArray(raw)) return board;
  for (let i = 0; i < 9; i++) {
    const val = raw[i];
    board[i] = val === "X" || val === "O" ? val : null;
  }
  return board;
}

export function nextTurn(current: PlayerSymbol): PlayerSymbol {
  return current === "X" ? "O" : "X";
}

export function countMarks(board: BoardState, symbol: PlayerSymbol): number {
  return board.filter((cell) => cell === symbol).length;
}

export function isCellEmpty(board: BoardState, cell: number): boolean {
  return board[cell] === null;
}

export function isPlayersMark(board: BoardState, cell: number, symbol: PlayerSymbol): boolean {
  return board[cell] === symbol;
}

/**
 * Evaluate the board for a win. Returns winner and winning line if found.
 */
export function evaluateBoard(
  board: BoardState,
  config: GameConfig = DEFAULT_GAME_CONFIG
): GameEvaluation {
  for (const line of config.winningLines) {
    const [a, b, c] = line;
    const va = board[a];
    const vb = board[b];
    const vc = board[c];
    if (va !== null && va === vb && va === vc) {
      return {
        winner: va,
        winningLine: line,
        isComplete: true,
      };
    }
  }

  return { winner: null, winningLine: null, isComplete: false };
}

/**
 * Validate a move before applying it.
 * Returns an error message if invalid, or null if valid.
 */
export function validateMove({
  board,
  currentTurn,
  playerSymbol,
  removedCell,
  placedCell,
  config,
}: {
  board: BoardState;
  currentTurn: PlayerSymbol;
  playerSymbol: PlayerSymbol;
  removedCell: number | null;
  placedCell: number;
  config?: GameConfig;
}): { error: string | null } {
  const cfg = config ?? DEFAULT_GAME_CONFIG;

  // Must act on your turn
  if (currentTurn !== playerSymbol) {
    return { error: "Not your turn" };
  }

  // Placed cell must be in range
  if (placedCell < 0 || placedCell >= board.length) {
    return { error: "Invalid cell" };
  }

  const myMarks = countMarks(board, playerSymbol);

  if (removedCell === null) {
    // Placement-only move
    if (myMarks >= cfg.maxMarksPerPlayer) {
      return {
        error: "You must select one of your existing marks to move before placing",
      };
    }
    if (!isCellEmpty(board, placedCell)) {
      return { error: "Cell is occupied" };
    }
  } else {
    // Move + place (atomic)
    if (myMarks < cfg.maxMarksPerPlayer) {
      return { error: "You have fewer than three marks; place directly" };
    }
    if (!isPlayersMark(board, removedCell, playerSymbol)) {
      return { error: "You can only move your own marks" };
    }
    if (!isCellEmpty(board, placedCell)) {
      return { error: "Target cell is occupied" };
    }
    if (removedCell === placedCell) {
      return { error: "Cannot move a mark to the same cell" };
    }
  }

  return { error: null };
}

/**
 * Apply a validated move to the board, returning the new board state.
 */
export function applyMove({
  board,
  playerSymbol,
  removedCell,
  placedCell,
}: {
  board: BoardState;
  playerSymbol: PlayerSymbol;
  removedCell: number | null;
  placedCell: number;
}): BoardState {
  const next = [...board] as BoardState;

  if (removedCell !== null) {
    next[removedCell] = null;
  }
  next[placedCell] = playerSymbol;

  return next;
}

/**
 * Check if the board is full (draw condition for standard rules).
 * Note: With max 3 marks per player on 3x3, board never fills.
 * Kept for future rule variants.
 */
export function isBoardFull(board: BoardState): boolean {
  return board.every((cell) => cell !== null);
}

/**
 * Determine match result type from winner.
 */
export function resultTypeFromWinner(
  winner: PlayerSymbol | null
): MatchResultType {
  if (winner === "X") return "x_win";
  if (winner === "O") return "o_win";
  return "draw";
}
