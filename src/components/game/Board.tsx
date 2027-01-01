"use client";

import { useEffect, useMemo, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import {
  DEFAULT_GAME_CONFIG,
  applyMove,
  countMarks,
  evaluateBoard,
  normalizeBoard,
  validateMove,
  type BoardState,
  type PlayerSymbol,
} from "@/lib/game";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface BoardProps {
  roomId: string;
  gameId: string;
  boardState: unknown;
  currentTurn: PlayerSymbol;
  mySymbol: PlayerSymbol | undefined;
  gameStatus: string;
  winner: PlayerSymbol | null;
  moveCount: number;
  playerXName?: string;
  playerOName?: string;
}

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

export function Board({
  roomId,
  gameId,
  boardState,
  currentTurn,
  mySymbol,
  gameStatus,
  winner,
  moveCount,
  playerXName = "Player X",
  playerOName = "Player O",
}: BoardProps) {
  const normalizedPropBoard = useMemo(() => normalizeBoard(boardState), [boardState]);
  const [board, setBoard] = useState<BoardState>(normalizedPropBoard);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rematchLoading, setRematchLoading] = useState(false);

  // Sync authoritative server state
  useEffect(() => {
    setBoard(normalizedPropBoard);
    setSelectedCell(null);
    setMoveError(null);
    setSubmitting(false);
  }, [normalizedPropBoard, currentTurn, winner, gameStatus, moveCount]);

  const isMyTurn = Boolean(mySymbol && currentTurn === mySymbol);
  const isGameActive = gameStatus === "active";
  const gameOver = gameStatus === "completed" || winner !== null;

  const evaluation = useMemo(
    () => evaluateBoard(board, DEFAULT_GAME_CONFIG),
    [board]
  );
  const winningLine = evaluation.winningLine;

  const myMarksCount = mySymbol ? countMarks(board, mySymbol) : 0;
  const inThreeMarkPhase = myMarksCount >= DEFAULT_GAME_CONFIG.maxMarksPerPlayer;

  const submitMoveToServer = async (
    removedCell: number | null,
    placedCell: number
  ) => {
    if (!mySymbol) return;
    const prevBoard = board;
    const optimisticBoard = applyMove({
      board,
      playerSymbol: mySymbol,
      removedCell,
      placedCell,
    });

    setBoard(optimisticBoard);
    setSubmitting(true);
    setMoveError(null);

    try {
      const supabase = getSupabase();
      const { error } = await supabase.rpc("make_move", {
        p_game_id: gameId,
        p_removed_cell: removedCell,
        p_placed_cell: placedCell,
      });

      if (error) {
        throw new Error(error.message);
      }
      setSelectedCell(null);
    } catch (err) {
      setBoard(prevBoard);
      setMoveError(err instanceof Error ? err.message : "Invalid move");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCellClick = async (cellIndex: number) => {
    if (!isGameActive || !isMyTurn || !mySymbol || submitting) return;
    setMoveError(null);

    const cellValue = board[cellIndex];

    if (inThreeMarkPhase) {
      if (selectedCell === null) {
        // Step 1: select one of your own 3 marks to move
        if (cellValue === mySymbol) {
          setSelectedCell(cellIndex);
        } else {
          setMoveError("Select one of your own marks to move");
        }
        return;
      }

      // Clicking the already-selected mark deselects it
      if (selectedCell === cellIndex) {
        setSelectedCell(null);
        return;
      }

      // Clicking another of your own marks switches selection
      if (cellValue === mySymbol) {
        setSelectedCell(cellIndex);
        return;
      }

      // Step 2: place onto an empty cell
      const validation = validateMove({
        board,
        currentTurn,
        playerSymbol: mySymbol,
        removedCell: selectedCell,
        placedCell: cellIndex,
        config: DEFAULT_GAME_CONFIG,
      });

      if (validation.error) {
        setMoveError(validation.error);
        return;
      }

      await submitMoveToServer(selectedCell, cellIndex);
      return;
    }

    // Placement phase (< 3 marks)
    const validation = validateMove({
      board,
      currentTurn,
      playerSymbol: mySymbol,
      removedCell: null,
      placedCell: cellIndex,
      config: DEFAULT_GAME_CONFIG,
    });

    if (validation.error) {
      setMoveError(validation.error);
      return;
    }

    await submitMoveToServer(null, cellIndex);
  };

  const handleRematch = async () => {
    setRematchLoading(true);
    setMoveError(null);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.rpc("start_rematch", {
        p_room_id: roomId,
      });
      if (error) throw new Error(error.message);
    } catch (err) {
      setMoveError(err instanceof Error ? err.message : "Failed to start rematch");
    } finally {
      setRematchLoading(false);
    }
  };

  const statusText = (() => {
    if (gameOver) {
      if (winner) {
        return winner === mySymbol ? "You won!" : `Player ${winner} wins!`;
      }
      return "Match ended";
    }
    if (!isGameActive) return "Waiting for both players";
    if (!mySymbol) return `Player ${currentTurn}'s turn`;
    if (!isMyTurn) return `Waiting for Player ${currentTurn}...`;
    if (inThreeMarkPhase) {
      return selectedCell === null
        ? "Your turn — Select one of your marks to move"
        : "Your turn — Choose an empty cell";
    }
    return "Your turn — Place a mark";
  })();

  return (
    <Card padding="md" className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-md items-center justify-between gap-3">
        <div className="flex flex-col items-start gap-1">
          <span className="text-xs font-medium text-muted truncate max-w-[120px]">
            {playerXName}
          </span>
          <Badge variant={currentTurn === "X" && isGameActive ? "purple" : "neutral"}>
            X {mySymbol === "X" ? "(You)" : ""}
          </Badge>
        </div>

        <div className="text-xs font-mono text-muted">
          Move {moveCount}
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="text-xs font-medium text-muted truncate max-w-[120px]">
            {playerOName}
          </span>
          <Badge variant={currentTurn === "O" && isGameActive ? "orange" : "neutral"}>
            O {mySymbol === "O" ? "(You)" : ""}
          </Badge>
        </div>
      </div>

      <div
        className={`w-full max-w-md rounded-xl border px-3 py-2 text-center text-sm font-medium transition-colors ${
          gameOver
            ? "border-mint/40 bg-mint-soft text-mint"
            : isMyTurn && isGameActive
              ? mySymbol === "X"
                ? "border-purple/30 bg-purple-soft text-purple"
                : "border-orange/30 bg-orange-soft text-orange"
              : "border-border bg-subtle text-muted"
        }`}
      >
        {statusText}
      </div>

      {moveError && (
        <div
          role="alert"
          className="w-full max-w-md rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-center text-xs font-medium text-danger"
        >
          {moveError}
        </div>
      )}

      <div
        className="grid w-full max-w-sm grid-cols-3 gap-2.5 p-1"
        role="grid"
        aria-label="Three-Mark Tic-Tac-Toe Board"
      >
        {board.map((cell, index) => {
          const isWinCell = winningLine?.includes(index) ?? false;
          const isSel = index === selectedCell;
          const isEmpty = cell === null;
          const isOwnMark = Boolean(mySymbol && cell === mySymbol);

          const canClick =
            isGameActive &&
            isMyTurn &&
            !submitting &&
            (inThreeMarkPhase
              ? selectedCell === null
                ? isOwnMark
                : isOwnMark || isEmpty
              : isEmpty);

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleCellClick(index)}
              disabled={!canClick}
              className={`
                relative flex aspect-square items-center justify-center rounded-2xl border-2 text-4xl font-bold transition-all duration-150
                ${isWinCell ? "border-mint bg-mint-soft" : "border-border bg-surface"}
                ${isSel ? "border-mint ring-2 ring-mint/60 bg-mint-soft/50 scale-[0.97]" : ""}
                ${
                  !isSel &&
                  isGameActive &&
                  isMyTurn &&
                  inThreeMarkPhase &&
                  selectedCell === null &&
                  isOwnMark
                    ? mySymbol === "X"
                      ? "border-purple/50 bg-purple-soft/60 hover:border-purple cursor-pointer"
                      : "border-orange/50 bg-orange-soft/60 hover:border-orange cursor-pointer"
                    : ""
                }
                ${
                  canClick && isEmpty
                    ? "hover:bg-subtle hover:border-border-strong cursor-pointer"
                    : ""
                }
                ${!canClick ? "cursor-default" : ""}
              `}
              aria-label={
                cell
                  ? `Cell ${index + 1}: ${cell}${isSel ? " (selected)" : ""}`
                  : `Cell ${index + 1}: empty`
              }
            >
              {cell === "X" ? (
                <span className="text-purple select-none">X</span>
              ) : cell === "O" ? (
                <span className="text-orange select-none">O</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {gameOver && mySymbol ? (
        <Button
          variant="accent"
          size="md"
          onClick={handleRematch}
          disabled={rematchLoading}
        >
          {rematchLoading ? "Starting..." : "Play Again"}
        </Button>
      ) : null}
    </Card>
  );
}
