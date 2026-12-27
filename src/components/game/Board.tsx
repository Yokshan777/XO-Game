"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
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
  const normalizedPropBoard = useMemo(
    () => normalizeBoard(boardState),
    [boardState]
  );
  const [board, setBoard] = useState<BoardState>(normalizedPropBoard);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rematchLoading, setRematchLoading] = useState(false);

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

  const xMarksCount = countMarks(board, "X");
  const oMarksCount = countMarks(board, "O");
  const myMarksCount = mySymbol ? countMarks(board, mySymbol) : 0;
  const inThreeMarkPhase =
    myMarksCount >= DEFAULT_GAME_CONFIG.maxMarksPerPlayer;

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
        if (cellValue === mySymbol) {
          setSelectedCell(cellIndex);
        } else {
          setMoveError("Select one of your own marks to move");
        }
        return;
      }

      if (selectedCell === cellIndex) {
        setSelectedCell(null);
        return;
      }

      if (cellValue === mySymbol) {
        setSelectedCell(cellIndex);
        return;
      }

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
      setMoveError(
        err instanceof Error ? err.message : "Failed to start rematch"
      );
    } finally {
      setRematchLoading(false);
    }
  };

  const headlineText = (() => {
    if (gameOver) {
      if (winner) {
        return winner === mySymbol
          ? "Great Job! You Won"
          : `${winner === "X" ? playerXName : playerOName} Wins`;
      }
      return "Match Complete";
    }
    if (!isGameActive) return "Waiting for both players";
    if (!mySymbol) return `${currentTurn === "X" ? playerXName : playerOName}'s Turn`;
    if (!isMyTurn) return `Waiting for ${currentTurn === "X" ? playerXName : playerOName}…`;
    if (inThreeMarkPhase) {
      return selectedCell === null
        ? "Select one of your marks to move"
        : "Choose an empty tile to place";
    }
    return "Place your mark on the board";
  })();

  const turnPill = (() => {
    if (gameOver) {
      return (
        <span className="rounded-full bg-mint px-3.5 py-1 text-xs font-bold text-[#1d2432]">
          Finished
        </span>
      );
    }
    if (!isGameActive) {
      return (
        <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white">
          Waiting
        </span>
      );
    }
    return (
      <span
        className={`rounded-full px-3.5 py-1 text-xs font-bold text-white ${
          currentTurn === "X" ? "bg-gradient-warm" : "bg-gradient-cool"
        }`}
      >
        {isMyTurn ? "Your Turn" : `Player ${currentTurn}`}
      </span>
    );
  })();

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Editorial Dark Split-Header */}
      <div className="bg-gradient-panel px-5 pt-5 pb-9 text-white sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs uppercase tracking-wider text-white/70">
            Move {String(moveCount).padStart(2, "0")}
          </span>
          {turnPill}
        </div>
        <h2 className="font-display mt-2.5 text-xl font-bold leading-snug sm:text-2xl text-white">
          {headlineText}
        </h2>
      </div>

      {/* Rounded Sheet Rising From Below */}
      <div className="-mt-5 rounded-t-3xl bg-surface px-5 pt-6 pb-6 sm:px-6">
        {moveError && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft px-3.5 py-2 text-center text-xs font-medium text-danger"
          >
            {moveError}
          </div>
        )}

        <div
          className="mx-auto grid w-full max-w-sm grid-cols-3 gap-3"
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
                  shadow-[0_2px_10px_-4px_rgba(60,45,30,0.12)] dark:shadow-none
                  ${
                    isWinCell
                      ? "border-mint bg-mint-soft/70"
                      : isSel
                        ? "border-mint bg-mint-soft/50 scale-[0.97]"
                        : "border-border bg-background"
                  }
                  ${
                    !isSel &&
                    isGameActive &&
                    isMyTurn &&
                    inThreeMarkPhase &&
                    selectedCell === null &&
                    isOwnMark
                      ? mySymbol === "X"
                        ? "border-purple/50 bg-purple-soft/50 hover:border-purple cursor-pointer"
                        : "border-orange/50 bg-orange-soft/50 hover:border-orange cursor-pointer"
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

                {(isSel || isWinCell) && (
                  <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-mint text-[#1d2432]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Segmented 3-Mark Indicators */}
        <div className="mx-auto mt-6 flex w-full max-w-sm items-center justify-between gap-4 border-t border-border pt-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-purple">
              {playerXName}
            </span>
            <div className="flex items-center gap-1" aria-label={`Player X marks: ${xMarksCount} of 3`}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-4 w-2 rounded-full transition-colors ${
                    i < xMarksCount ? "bg-purple" : "bg-border"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1" aria-label={`Player O marks: ${oMarksCount} of 3`}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-4 w-2 rounded-full transition-colors ${
                    i < oMarksCount ? "bg-orange" : "bg-border"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-orange">
              {playerOName}
            </span>
          </div>
        </div>

        {gameOver && mySymbol ? (
          <div className="mx-auto mt-5 w-full max-w-sm">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleRematch}
              disabled={rematchLoading}
            >
              {rematchLoading ? "Starting Rematch..." : "Play Again"}
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
