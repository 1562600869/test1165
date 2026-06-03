const GRID_SIZE = 6;
const STORAGE_KEY = 'lightup_best_steps';

const state = {
  grid: [],
  steps: 0,
  startTime: null,
  winTime: null,
  timerInterval: null,
  isWon: false,
  flipAnimations: [],
};

function initGrid() {
  state.grid = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    state.grid[r] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      state.grid[r][c] = true;
    }
  }
}

function generatePuzzle() {
  initGrid();
  const flipCount = 5 + Math.floor(Math.random() * 6);
  const flipped = new Set();
  while (flipped.size < flipCount) {
    const r = Math.floor(Math.random() * GRID_SIZE);
    const c = Math.floor(Math.random() * GRID_SIZE);
    const key = r * GRID_SIZE + c;
    if (!flipped.has(key)) {
      flipped.add(key);
      toggleAt(r, c);
    }
  }
  if (checkWin()) {
    generatePuzzle();
  }
}

function toggleAt(row, col) {
  const directions = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
  const flipped = [];
  for (const [dr, dc] of directions) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
      state.grid[nr][nc] = !state.grid[nr][nc];
      flipped.push({ row: nr, col: nc });
    }
  }
  return flipped;
}

function handleClick(row, col) {
  if (state.isWon) return null;

  if (!state.startTime) {
    state.startTime = Date.now();
    startTimer();
  }

  const flipped = toggleAt(row, col);
  state.steps++;

  state.flipAnimations = flipped.map(({ row: r, col: c }) => ({
    row: r,
    col: c,
    startTime: performance.now(),
    duration: 250,
  }));

  if (checkWin()) {
    state.isWon = true;
    state.winTime = Date.now();
    stopTimer();
    const elapsed = getElapsedTime();
    const best = getBestSteps();
    const isNewRecord = best === null || state.steps < best;
    if (isNewRecord) {
      saveBestSteps(state.steps);
    }
    return {
      won: true,
      steps: state.steps,
      time: elapsed,
      isNewRecord,
      bestSteps: isNewRecord ? state.steps : best,
    };
  }

  return { won: false };
}

function checkWin() {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!state.grid[r][c]) return false;
    }
  }
  return true;
}

function startTimer() {
  if (state.timerInterval) return;
  state.timerInterval = setInterval(() => {
    if (typeof window.updateTimerDisplay === 'function') {
      window.updateTimerDisplay(getElapsedTime());
    }
  }, 100);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function getElapsedTime() {
  if (!state.startTime) return 0;
  const end = state.winTime || Date.now();
  return Math.floor((end - state.startTime) / 1000);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getBestSteps() {
  const val = localStorage.getItem(STORAGE_KEY);
  return val !== null ? parseInt(val, 10) : null;
}

function saveBestSteps(steps) {
  localStorage.setItem(STORAGE_KEY, String(steps));
}

function resetGame() {
  stopTimer();
  state.steps = 0;
  state.startTime = null;
  state.winTime = null;
  state.isWon = false;
  state.flipAnimations = [];
  generatePuzzle();
}

function getCellState(row, col) {
  return state.grid[row][col];
}

function getSteps() {
  return state.steps;
}

function getIsWon() {
  return state.isWon;
}

function getFlipAnimations() {
  return state.flipAnimations;
}

window.Game = {
  GRID_SIZE,
  generatePuzzle,
  handleClick,
  resetGame,
  getCellState,
  getSteps,
  getElapsedTime,
  formatTime,
  getBestSteps,
  getIsWon,
  getFlipAnimations,
};
