import {
  generatePuzzle,
  getConflicts,
  getHintIndices,
  isSolved,
} from './sudoku.js';

const grid = document.querySelector('#sudoku-grid');
const difficultySelect = document.querySelector('#difficulty');
const newGameButton = document.querySelector('#new-game');
const resetButton = document.querySelector('#reset');
const hintButton = document.querySelector('#hint');
const numberPad = document.querySelector('#number-pad');
const timerElement = document.querySelector('#timer');
const mistakesElement = document.querySelector('#mistakes');
const hintsElement = document.querySelector('#hints');
const statusElement = document.querySelector('#status');
const numberButtons = [...numberPad.querySelectorAll('button[data-value]')];
const cells = [];

const state = {
  puzzle: [],
  solution: [],
  board: [],
  selected: null,
  difficulty: 'medium',
  mistakes: 0,
  hints: 0,
  hinted: new Set(),
  startedAt: 0,
  elapsed: 0,
  timer: null,
  completed: false,
  generating: false,
};

function formatTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function setStatus(message) {
  statusElement.textContent = message;
}

function updateControlStates() {
  const busy = state.generating;
  const noGame = state.puzzle.length === 0;
  newGameButton.disabled = busy;
  difficultySelect.disabled = busy;
  resetButton.disabled = busy || noGame;
  hintButton.disabled = busy || noGame || state.completed;
  numberButtons.forEach((button) => {
    button.disabled = busy || noGame || state.completed;
  });
}

function render() {
  const conflicts = getConflicts(state.board);
  const selectedRow = state.selected === null ? null : Math.floor(state.selected / 9);
  const selectedColumn = state.selected === null ? null : state.selected % 9;

  cells.forEach((cell, index) => {
    const value = state.board[index] || 0;
    const given = Boolean(state.puzzle[index]);
    const incorrect = value !== 0 && value !== state.solution[index];
    const selected = state.selected === index;
    const related = state.selected !== null && !selected && (
      Math.floor(index / 9) === selectedRow
      || index % 9 === selectedColumn
      || (
        Math.floor(index / 27) === Math.floor(state.selected / 27)
        && Math.floor((index % 9) / 3) === Math.floor((state.selected % 9) / 3)
      )
    );

    cell.textContent = value === 0 ? '' : String(value);
    cell.classList.toggle('given', given);
    cell.classList.toggle('selected', selected);
    cell.classList.toggle('related', related);
    cell.classList.toggle('error', incorrect && !given);
    cell.classList.toggle('conflict', conflicts.has(index));
    cell.classList.toggle('hinted', state.hinted.has(index));

    const row = Math.floor(index / 9) + 1;
    const column = (index % 9) + 1;
    const content = given ? `gegeben ${value}` : value === 0 ? 'leer' : `Eingabe ${value}`;
    cell.setAttribute('aria-label', `Zeile ${row}, Spalte ${column}, ${content}`);
  });

  timerElement.textContent = formatTime(state.elapsed);
  mistakesElement.textContent = String(state.mistakes);
  hintsElement.textContent = String(state.hints);
  updateControlStates();
}

function startTimer() {
  state.startedAt = Date.now();
  state.elapsed = 0;
  state.timer = setInterval(() => {
    state.elapsed = Date.now() - state.startedAt;
    timerElement.textContent = formatTime(state.elapsed);
  }, 1000);
}

function stopTimer() {
  if (state.timer !== null) {
    state.elapsed = Date.now() - state.startedAt;
    clearInterval(state.timer);
    state.timer = null;
  }
}

function completeGame() {
  state.completed = true;
  stopTimer();
  setStatus(`Gelöst in ${formatTime(state.elapsed)} mit ${state.mistakes} Fehlern.`);
  render();
}

function selectCell(index) {
  if (state.generating || state.puzzle.length === 0) {
    return;
  }
  state.selected = index;
  render();
}

function enterValue(value) {
  if (state.generating || state.completed || state.selected === null || state.puzzle.length === 0) {
    return;
  }

  const index = state.selected;
  if (state.puzzle[index] !== 0) {
    setStatus('Vorgegebene Felder können nicht verändert werden.');
    return;
  }

  if (state.board[index] === value) {
    return;
  }

  state.board[index] = value;
  state.hinted.delete(index);
  if (value !== 0 && value !== state.solution[index]) {
    state.mistakes += 1;
  }

  if (isSolved(state.board, state.solution)) {
    completeGame();
    return;
  }

  render();
  if (value === 0) {
    setStatus('Feld geleert.');
  } else if (value === state.solution[index]) {
    setStatus('Richtig.');
  } else {
    setStatus('Diese Zahl passt nicht an diese Position.');
  }
}

function showHint() {
  if (state.generating || state.completed || state.puzzle.length === 0) {
    return;
  }

  const indices = getHintIndices(state.board, state.solution);
  if (indices.length === 0) {
    completeGame();
    return;
  }

  const emptyIndices = indices.filter((index) => state.board[index] === 0);
  const candidates = emptyIndices.length > 0 ? emptyIndices : indices;
  const index = candidates[Math.floor(Math.random() * candidates.length)];
  state.board[index] = state.solution[index];
  state.hinted.add(index);
  state.hints += 1;
  state.selected = index;

  if (isSolved(state.board, state.solution)) {
    completeGame();
    return;
  }

  render();
  setStatus(`Hinweis für Zeile ${Math.floor(index / 9) + 1}, Spalte ${(index % 9) + 1}.`);
}

function resetGame() {
  if (state.generating || state.puzzle.length === 0) {
    return;
  }

  stopTimer();
  state.board = [...state.puzzle];
  state.selected = null;
  state.mistakes = 0;
  state.hints = 0;
  state.hinted.clear();
  state.completed = false;
  startTimer();
  render();
  setStatus('Das aktuelle Sudoku wurde zurückgesetzt.');
}

async function startNewGame() {
  if (state.generating) {
    return;
  }

  state.generating = true;
  updateControlStates();
  setStatus('Sudoku wird erzeugt …');
  await new Promise((resolve) => setTimeout(resolve, 30));

  try {
    const difficulty = difficultySelect.value;
    const { puzzle, solution } = generatePuzzle(difficulty);
    stopTimer();
    state.puzzle = puzzle;
    state.solution = solution;
    state.board = [...puzzle];
    state.selected = null;
    state.difficulty = difficulty;
    state.mistakes = 0;
    state.hints = 0;
    state.hinted.clear();
    state.completed = false;
    startTimer();
    render();
    setStatus('Viel Erfolg! Wähle ein leeres Feld.');
  } catch {
    setStatus('Das Sudoku konnte nicht erzeugt werden. Bitte versuche es erneut.');
  } finally {
    state.generating = false;
    updateControlStates();
  }
}

function handleCellKeydown(event) {
  const index = Number(event.currentTarget.dataset.index);
  let nextIndex = null;

  if (event.key === 'ArrowUp' && index >= 9) {
    nextIndex = index - 9;
  } else if (event.key === 'ArrowDown' && index < 72) {
    nextIndex = index + 9;
  } else if (event.key === 'ArrowLeft' && index % 9 > 0) {
    nextIndex = index - 1;
  } else if (event.key === 'ArrowRight' && index % 9 < 8) {
    nextIndex = index + 1;
  } else if (event.key === 'Home') {
    nextIndex = Math.floor(index / 9) * 9;
  } else if (event.key === 'End') {
    nextIndex = Math.floor(index / 9) * 9 + 8;
  }

  if (nextIndex !== null) {
    event.preventDefault();
    state.selected = nextIndex;
    cells[nextIndex].focus();
    render();
    return;
  }

  if (/^[1-9]$/.test(event.key)) {
    event.preventDefault();
    state.selected = index;
    enterValue(Number(event.key));
  } else if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault();
    state.selected = index;
    enterValue(0);
  }
}

function buildGrid() {
  for (let index = 0; index < 81; index += 1) {
    const cell = document.createElement('button');
    const row = Math.floor(index / 9);
    const column = index % 9;
    cell.type = 'button';
    cell.className = 'cell';
    cell.dataset.index = String(index);
    if (column === 2 || column === 5) {
      cell.classList.add('box-right');
    }
    if (row === 2 || row === 5) {
      cell.classList.add('box-bottom');
    }
    cell.addEventListener('click', () => selectCell(index));
    cell.addEventListener('keydown', handleCellKeydown);
    grid.append(cell);
    cells.push(cell);
  }
}

newGameButton.addEventListener('click', startNewGame);
resetButton.addEventListener('click', resetGame);
hintButton.addEventListener('click', showHint);
numberPad.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-value]');
  if (button) {
    enterValue(Number(button.dataset.value));
  }
});

buildGrid();
render();
startNewGame();
