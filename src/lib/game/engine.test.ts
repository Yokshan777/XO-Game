import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyMove,
  countMarks,
  emptyBoard,
  evaluateBoard,
  nextTurn,
  normalizeBoard,
  validateMove,
} from "./engine";

describe("Three-Mark Tic-Tac-Toe Engine", () => {
  it("normalizes empty or malformed board states to 9 nulls", () => {
    assert.deepEqual(normalizeBoard([]), emptyBoard());
    assert.deepEqual(normalizeBoard(null), emptyBoard());
    assert.deepEqual(normalizeBoard(["X", "bad", "O"]), [
      "X",
      null,
      "O",
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("allows normal placement for first 3 marks per player", () => {
    let board = emptyBoard();
    assert.equal(
      validateMove({
        board,
        currentTurn: "X",
        playerSymbol: "X",
        removedCell: null,
        placedCell: 0,
      }).error,
      null
    );
    board = applyMove({ board, playerSymbol: "X", removedCell: null, placedCell: 0 });
    assert.equal(countMarks(board, "X"), 1);
    assert.equal(nextTurn("X"), "O");
  });

  it("rejects out-of-turn and occupied-cell moves", () => {
    const board = normalizeBoard(["X", null, null, null, null, null, null, null, null]);
    assert.equal(
      validateMove({
        board,
        currentTurn: "O",
        playerSymbol: "X",
        removedCell: null,
        placedCell: 1,
      }).error,
      "Not your turn"
    );
    assert.equal(
      validateMove({
        board,
        currentTurn: "O",
        playerSymbol: "O",
        removedCell: null,
        placedCell: 0,
      }).error,
      "Cell is occupied"
    );
  });

  it("enforces three-mark cap and atomic remove + place on 4th+ move", () => {
    const board = normalizeBoard(["X", "O", "X", "O", "X", "O", null, null, null]);

    // Cannot place a 4th mark without removing one
    assert.ok(
      validateMove({
        board,
        currentTurn: "X",
        playerSymbol: "X",
        removedCell: null,
        placedCell: 6,
      }).error
    );

    // Cannot remove opponent's mark
    assert.equal(
      validateMove({
        board,
        currentTurn: "X",
        playerSymbol: "X",
        removedCell: 1,
        placedCell: 6,
      }).error,
      "You can only move your own marks"
    );

    // Valid atomic move: remove 0, place at 6
    assert.equal(
      validateMove({
        board,
        currentTurn: "X",
        playerSymbol: "X",
        removedCell: 0,
        placedCell: 6,
      }).error,
      null
    );

    const updated = applyMove({
      board,
      playerSymbol: "X",
      removedCell: 0,
      placedCell: 6,
    });
    assert.equal(updated[0], null);
    assert.equal(updated[6], "X");
    assert.equal(countMarks(updated, "X"), 3);

    // Diagonal 2-4-6 win for X
    const evalResult = evaluateBoard(updated);
    assert.equal(evalResult.isComplete, true);
    assert.equal(evalResult.winner, "X");
    assert.deepEqual(evalResult.winningLine, [2, 4, 6]);
  });
});
