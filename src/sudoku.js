export const BOARD_SIZE = 81;

export const DIFFICULTIES = Object.freeze({
  easy: { label: 'Leicht', clues: 45 },
  medium: { label: 'Mittel', clues: 36 },
  hard: { label: 'Schwer', clues: 28 },
});

export function createEmptyBoard() {
  return Array(BOARD_SIZE).fill(0);
}

export function candidatesFor(board, index) {
  if (board[index] !== 0) {
    return [];
  }

  const used = Array(10).fill(false);
  const row = Math.floor(index / 9);
  const column = index % 9;

  for (let offset = 0; offset < 9; offset += 1) {
    used[board[row * 9 + offset]] = true;
    used[board[offset * 9 + column]] = true;
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxColumn = Math.floor(column / 3) * 3;

  for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
    for (let columnOffset = 0; columnOffset < 3; columnOffset += 1) {
      used[board[(boxRow + rowOffset) * 9 + boxColumn + columnOffset]] = true;
    }
  }

  const candidates = [];
  for (let value = 1; value <= 9; value += 1) {
    if (!used[value]) {
      candidates.push(value);
    }
  }
  return candidates;
}

export function isValidPlacement(board, index, value) {
  if (!Number.isInteger(value) || value < 1 || value > 9 || index < 0 || index >= BOARD_SIZE) {
    return false;
  }

  const row = Math.floor(index / 9);
  const column = index % 9;
  const boxRow = Math.floor(row / 3);
  const boxColumn = Math.floor(column / 3);

  for (let other = 0; other < BOARD_SIZE; other += 1) {
    if (other === index) {
      continue;
    }

    const sameRow = Math.floor(other / 9) === row;
    const sameColumn = other % 9 === column;
    const sameBox = Math.floor(Math.floor(other / 9) / 3) === boxRow
      && Math.floor((other % 9) / 3) === boxColumn;

    if ((sameRow || sameColumn || sameBox) && board[other] === value) {
      return false;
    }
  }

  return true;
}

export function getConflicts(board) {
  const conflicts = new Set();
  const groups = [];

  for (let row = 0; row < 9; row += 1) {
    groups.push(Array.from({ length: 9 }, (_, column) => row * 9 + column));
  }

  for (let column = 0; column < 9; column += 1) {
    groups.push(Array.from({ length: 9 }, (_, row) => row * 9 + column));
  }

  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxColumn = 0; boxColumn < 3; boxColumn += 1) {
      const group = [];
      for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
        for (let columnOffset = 0; columnOffset < 3; columnOffset += 1) {
          group.push((boxRow * 3 + rowOffset) * 9 + boxColumn * 3 + columnOffset);
        }
      }
      groups.push(group);
    }
  }

  for (const group of groups) {
    const values = new Map();
    for (const index of group) {
      const value = board[index];
      if (value === 0 || value === undefined || value === null) {
        continue;
      }
      if (!values.has(value)) {
        values.set(value, []);
      }
      values.get(value).push(index);
    }
    for (const indices of values.values()) {
      if (indices.length > 1) {
        indices.forEach((index) => conflicts.add(index));
      }
    }
  }

  return conflicts;
}

function hasValidBoard(board) {
  return board.length === BOARD_SIZE
    && board.every((value) => Number.isInteger(value) && value >= 0 && value <= 9)
    && getConflicts(board).size === 0;
}

export function isSolved(board, solution) {
  return board.length === BOARD_SIZE
    && solution.length === BOARD_SIZE
    && board.every((value, index) => value === solution[index]);
}

export function getHintIndices(board, solution) {
  const indices = [];
  for (let index = 0; index < BOARD_SIZE; index += 1) {
    if (board[index] !== solution[index]) {
      indices.push(index);
    }
  }
  return indices;
}

function shuffle(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function findBestCell(board) {
  let bestIndex = -1;
  let bestCandidates = null;

  for (let index = 0; index < BOARD_SIZE; index += 1) {
    if (board[index] !== 0) {
      continue;
    }

    const candidates = candidatesFor(board, index);
    if (candidates.length === 0) {
      return { index, candidates };
    }

    if (bestCandidates === null || candidates.length < bestCandidates.length) {
      bestIndex = index;
      bestCandidates = candidates;
      if (candidates.length === 1) {
        break;
      }
    }
  }

  return { index: bestIndex, candidates: bestCandidates };
}

function fillBoard(board, random, randomize) {
  const { index, candidates } = findBestCell(board);
  if (index === -1) {
    return true;
  }

  const values = randomize ? shuffle(candidates, random) : candidates;
  for (const value of values) {
    board[index] = value;
    if (fillBoard(board, random, randomize)) {
      return true;
    }
    board[index] = 0;
  }
  return false;
}

export function generateSolvedBoard(random = Math.random) {
  const board = createEmptyBoard();
  return fillBoard(board, random, true) ? board : null;
}

export function solve(board) {
  if (!hasValidBoard(board)) {
    return null;
  }
  const work = [...board];
  return fillBoard(work, Math.random, false) ? work : null;
}

export function countSolutions(board, limit = 2) {
  if (limit <= 0 || !hasValidBoard(board)) {
    return 0;
  }
  const work = [...board];
  let count = 0;

  function search() {
    if (count >= limit) {
      return;
    }

    const { index, candidates } = findBestCell(work);
    if (index === -1) {
      count += 1;
      return;
    }

    for (const value of candidates) {
      work[index] = value;
      search();
      work[index] = 0;
      if (count >= limit) {
        return;
      }
    }
  }

  search();
  return count;
}

export function generatePuzzle(difficulty = 'medium', random = Math.random) {
  const config = DIFFICULTIES[difficulty];
  if (!config) {
    throw new Error(`Unknown difficulty: ${difficulty}`);
  }

  const solution = generateSolvedBoard(random);
  if (!solution) {
    throw new Error('Could not generate a solved board');
  }

  const puzzle = [...solution];
  const positions = shuffle(Array.from({ length: BOARD_SIZE }, (_, index) => index), random);
  let clues = BOARD_SIZE;

  for (const index of positions) {
    if (clues <= config.clues) {
      break;
    }

    const backup = puzzle[index];
    puzzle[index] = 0;
    if (countSolutions(puzzle, 2) !== 1) {
      puzzle[index] = backup;
    } else {
      clues -= 1;
    }
  }

  return { puzzle, solution, clues };
}
