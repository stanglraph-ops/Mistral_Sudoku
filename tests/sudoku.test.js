import test from 'node:test';
import assert from 'node:assert/strict';
import {
  candidatesFor,
  countSolutions,
  createEmptyBoard,
  generatePuzzle,
  generateSolvedBoard,
  getConflicts,
  isSolved,
  isValidPlacement,
  solve,
} from '../src/sudoku.js';

const puzzle = [
  5, 3, 0, 0, 7, 0, 0, 0, 0,
  6, 0, 0, 1, 9, 5, 0, 0, 0,
  0, 9, 8, 0, 0, 0, 0, 6, 0,
  8, 0, 0, 0, 6, 0, 0, 0, 3,
  4, 0, 0, 8, 0, 3, 0, 0, 1,
  7, 0, 0, 0, 2, 0, 0, 0, 6,
  0, 6, 0, 0, 0, 0, 2, 8, 0,
  0, 0, 0, 4, 1, 9, 0, 0, 5,
  0, 0, 0, 0, 8, 0, 0, 7, 9,
];

const solution = [
  5, 3, 4, 6, 7, 8, 9, 1, 2,
  6, 7, 2, 1, 9, 5, 3, 4, 8,
  1, 9, 8, 3, 4, 2, 5, 6, 7,
  8, 5, 9, 7, 6, 1, 4, 2, 3,
  4, 2, 6, 8, 5, 3, 7, 9, 1,
  7, 1, 3, 9, 2, 4, 8, 5, 6,
  9, 6, 1, 5, 3, 7, 2, 8, 4,
  2, 8, 7, 4, 1, 9, 6, 3, 5,
  3, 4, 5, 2, 8, 6, 1, 7, 9,
];

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function assertValidSolution(board) {
  for (let row = 0; row < 9; row += 1) {
    const values = board.slice(row * 9, row * 9 + 9).sort((a, b) => a - b);
    assert.deepEqual(values, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }

  for (let column = 0; column < 9; column += 1) {
    const values = Array.from({ length: 9 }, (_, row) => board[row * 9 + column])
      .sort((a, b) => a - b);
    assert.deepEqual(values, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }

  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxColumn = 0; boxColumn < 3; boxColumn += 1) {
      const values = [];
      for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
        for (let columnOffset = 0; columnOffset < 3; columnOffset += 1) {
          values.push(board[(boxRow * 3 + rowOffset) * 9 + boxColumn * 3 + columnOffset]);
        }
      }
      assert.deepEqual(values.sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
  }
}

test('candidatesFor considers row, column and box', () => {
  const board = createEmptyBoard();
  assert.deepEqual(candidatesFor(board, 0), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  board[1] = 1;
  board[9] = 2;
  board[10] = 3;
  assert.deepEqual(candidatesFor(board, 0), [4, 5, 6, 7, 8, 9]);
});

test('isValidPlacement rejects duplicates and invalid values', () => {
  assert.equal(isValidPlacement(puzzle, 2, 4), true);
  assert.equal(isValidPlacement(puzzle, 2, 5), false);
  assert.equal(isValidPlacement(puzzle, 2, 6), false);
  assert.equal(isValidPlacement(puzzle, 2, 0), false);
});

test('getConflicts marks duplicate values', () => {
  assert.equal(getConflicts([]).size, 0);
  const board = createEmptyBoard();
  board[0] = 5;
  board[1] = 5;
  board[9] = 5;
  const conflicts = getConflicts(board);
  assert.ok(conflicts.has(0));
  assert.ok(conflicts.has(1));
  assert.ok(conflicts.has(9));
  assert.equal(conflicts.size, 3);
});

test('solve finds the known solution without changing the input', () => {
  const input = [...puzzle];
  assert.deepEqual(solve(input), solution);
  assert.deepEqual(input, puzzle);
});

test('countSolutions respects the limit', () => {
  assert.equal(countSolutions(puzzle), 1);
  assert.equal(countSolutions(createEmptyBoard(), 2), 2);
});

test('solve and countSolutions reject invalid boards', () => {
  const invalid = [...solution];
  invalid[1] = invalid[0];
  assert.equal(solve(invalid), null);
  assert.equal(countSolutions(invalid), 0);
});

test('isSolved requires every value to match', () => {
  assert.equal(isSolved(solution, solution), true);
  assert.equal(isSolved(puzzle, solution), false);
});

test('generateSolvedBoard creates a valid board', () => {
  const board = generateSolvedBoard(seededRandom(42));
  assert.ok(board);
  assertValidSolution(board);
});

test('generatePuzzle creates a unique puzzle with matching givens', () => {
  const generated = generatePuzzle('easy', seededRandom(123));
  assertValidSolution(generated.solution);
  assert.equal(countSolutions(generated.puzzle), 1);
  assert.equal(generated.puzzle.filter((value) => value !== 0).length, generated.clues);
  generated.puzzle.forEach((value, index) => {
    if (value !== 0) {
      assert.equal(value, generated.solution[index]);
    }
  });
});

test('generatePuzzle rejects unknown difficulties', () => {
  assert.throws(() => generatePuzzle('impossible'), /Unknown difficulty/);
});
