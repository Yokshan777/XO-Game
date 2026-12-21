"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  DEFAULT_GAME_CONFIG,
  evaluateBoard,
  nextTurn,
  validateMove,
  applyMove,
  countMarks,
  emptyBoard,
  type BoardState,
  type CellValue,
  type PlayerSymbol,
} from "@/lib/game";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

interface Participant {
  user_id: string;
  player_symbol: string;
}

interface BoardProps {
  roomId: string;
  gameId: string;
  boardState: unknown[];
  currentTurn: "X" | "O";
  mySymbol: "X" | "O";
  gameStatus: string;
  winner: "X" | "O" | null;
  participants: Participant[];
}

export function Board({
  roomId,
  gameId,
  boardState,
  currentTurn,
  mySymbol,
  gameStatus,
  winner,
  participants,
}: BoardProps) {
  const { user } = useAuth();
  const supabase = createBrowserSupabaseClient();
  const [board, setBoard] = useState<CellValue[]>(emptyBoard());
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [moveCount, setMoveCount] = useState<number>(0);
  const [isMyTurn, setIsMyTurn] = useState(currentTurn === mySymbol);
  const [gameOver, setGameOver] = useState(!!winner);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);

  // Sync board from props
  useEffect(() => {
    setBoard(boardState as CellValue[]);
    setIsMyTurn(currentTurn === mySymbol);
    setGameOver(!!winner);
    setSelectedCell(null);
    setMoveError(null);
  }, [boardState, currentTurn, winner, mySymbol]);

  const handleCellClick = async (cellIndex: number) => {
    setMoveError(null);

    const myMarks = countMarks(board as BoardState, mySymbol);
    const hasThreeMarks = myMarks >= DEFAULT_GAME_CONFIG.maxMarksPerPlayer;

    // Determine if this is a selection or placement
    let removedCell: number | null = null;
    let placedCell: number = cellIndex;

    if (hasThreeMarks) {
      // Player has 3 marks, must select one to move first
      if (selectedCell === null) {
        // First click: select one of my marks
        if (board[cellIndex] === mySymbol) {
          setSelectedCell(cellIndex);
        } else {
          setMoveError("Select one of your own marks to move");
        }
        return;
      } else {
        // Second click: place the mark
        if (selectedCell === cellIndex) {
          // Deselect
          setSelectedCell(null);
          return;
        }
        removedCell = selectedCell;
        placedCell = cellIndex;
        setSelectedCell(null);
      }
    } else {
      // Fewer than 3 marks, direct placement
      if (board[cellIndex] !== null) {
        setMoveError("Cell is occupied");
        return;
      }
    }

    // Validate the move
    const validation = validateMove({
      board: board as BoardState,
      currentTurn,
      playerSymbol: mySymbol,
      removedCell,
      placedCell,
      config: DEFAULT_GAME_CONFIG,
    });

    if (validation.error) {
      setMoveError(validation.error);
      return;
    }

    // Apply optimistically
    const newBoard = applyMove({ board: board as BoardState, playerSymbol: mySymbol, removedCell, placedCell });
    setBoard(newBoard);

    // Determine move number
    const nextMoveNumber = moveCount + 1;

    // Send to server via Supabase
    try {
      const { error: moveError } = await supabase
        .from("moves")
        .insert({
          game_id: gameId,
          player_id: user!.id,
          move_number: nextMoveNumber,
          removed_cell: removedCell,
          placed_cell: placedCell,
        });

      if (moveError) throw moveError;

      // Update the game state
      const { error: gameError } = await supabase
        .from("games")
        .update({
          board_state: newBoard,
          current_turn: nextTurn(currentTurn),
          move_count: nextMoveNumber,
        })
        .eq("id", gameId);

      if (gameError) throw gameError;

      setMoveCount(nextMoveNumber);

      // Evaluate for win
      const evaluation = evaluateBoard(newBoard as BoardState, DEFAULT_GAME_CONFIG);
      if (evaluation.isComplete) {
        setGameOver(true);
        setWinningLine(evaluation.winningLine ? [...evaluation.winningLine] : null);

        // Record match result
        const resultType = evaluation.winner ? (evaluation.winner === "X" ? "x_win" : "o_win") : "draw";
        const playerX = participants.find((p) => p.player_symbol === "X");
        const playerO = participants.find((p) => p.player_symbol === "O");

        await supabase.from("match_results").insert({
          game_id: gameId,
          winner_id: evaluation.winner ? user!.id : null,
          player_x_id: playerX?.user_id ?? null,
          player_o_id: playerO?.user_id ?? null,
          result_type: resultType,
        });

        await supabase
          .from("games")
          .update({
            game_status: "completed",
            winner: evaluation.winner ?? null,
            completed_at: new Date().toISOString(),
          })
          .eq("id", gameId);

        await supabase
          .from("rooms")
          .update({ status: "completed" })
          .eq("id", roomId);
      }
    } catch (err) {
      // Revert optimistic update on error
      setBoard(board);
      setMoveError(err instanceof Error ? err.message : "Move failed");
    }
  };

  const cellContent = (cell: PlayerSymbol | null) => {
    if (!cell) return null;
    return cell === "X" ? (
      <div className="text-purple text-2xl font-bold">X</div>
    ) : (
      <div className="text-orange text-2xl font-bold">O</div>
    );
  };

  const isWinningCell = (index: number) => {
    return winningLine?.includes(index) ?? false;
  };

  const isSelected = (index: number) => index === selectedCell;

  const myMarksCount = countMarks(board as BoardState, mySymbol);
  const mustSelectMark = myMarksCount >= DEFAULT_GAME_CONFIG.maxMarksPerPlayer && selectedCell === null;

  return (
    <Card padding="md" className="flex flex-col items-center gap-4">
      <div className="flex items-center justify-between w-full max-w-md gap-4">
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs text-muted">Player X</span>
          <Badge variant={currentTurn === "X" && !gameOver ? "purple" : "neutral"}>
            {currentTurn === "X" ? "Your turn" : "Waiting"}
          </Badge>
        </div>
        <div className="text-xs font-mono text-muted">
          Move {moveCount}
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs text-muted">Player O</span>
          <Badge variant={currentTurn === "O" && !gameOver ? "orange" : "neutral"}>
            {currentTurn === "O" ? "Your turn" : "Waiting"}
          </Badge>
        </div>
      </div>

      {mustSelectMark && (
        <div className="rounded-lg border border-purple/25 bg-purple-soft p-2 text-purple text-sm text-center">
          Select one of your marks to move, then tap an empty cell
        </div>
      )}

      {moveError && (
        <div className="rounded-lg border border-danger bg-danger-soft p-2 text-danger text-sm text-center">
          {moveError}
        </div>
      )}

      <div
        className="grid w-full max-w-md grid-cols-3 gap-1 p-2"
        style={{ aspectRatio: 1 }}
      >
        {board.map((cell, index) => {
          const isWinCell = isWinningCell(index);
          const isSel = isSelected(index);
          const occupied = cell !== null;
          const disabled = gameStatus !== "active" || !isMyTurn || occupied;

          // In mark-selection mode, only my marks are selectable
          const selectable = mustSelectMark ? board[index] === mySymbol : !occupied;

          return (
            <button
              key={index}
              onClick={() => !disabled && selectable && handleCellClick(index)}
              disabled={disabled || !selectable}
              className={`
                aspect-square rounded-xl border-2 transition-all duration-150
                ${isWinCell ? "border-mint bg-mint-soft" : "border-border bg-surface"}
                ${isSel ? "ring-2 ring-mint" : ""}
                ${mustSelectMark && board[index] === mySymbol ? "bg-purple-soft border-purple/50" : ""}
                ${occupied ? "" : "hover:bg-subtle hover:border-border-strong"}
              `}
              aria-label={cell ? `Player ${cell} at cell ${index + 1}` : `Empty cell ${index + 1}`}
            >
              {cellContent(cell)}
            </button>
          );
        })}
      </div>

      {gameOver && winner && (
        <div className="mt-2 text-sm font-bold text-foreground">
          Player {winner} wins!
        </div>
      )}

      {gameOver && !winner && (
        <div className="mt-2 text-sm font-bold text-foreground">
          Draw!
        </div>
      )}
    </Card>
  );
}
