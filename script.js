const COLS = 10;
const ROWS = 20;
const BLOCK = 24;

const COLORS = {
  I: "#4dd0e1",
  O: "#ffd54f",
  T: "#ba68c8",
  S: "#81c784",
  Z: "#e57373",
  J: "#64b5f6",
  L: "#ffb74d",
};

const SHAPES = {
  I: [
    [0, 1], [1, 1], [2, 1], [3, 1],
  ],
  O: [
    [0, 0], [1, 0], [0, 1], [1, 1],
  ],
  T: [
    [1, 0], [0, 1], [1, 1], [2, 1],
  ],
  S: [
    [1, 0], [2, 0], [0, 1], [1, 1],
  ],
  Z: [
    [0, 0], [1, 0], [1, 1], [2, 1],
  ],
  J: [
    [0, 0], [0, 1], [1, 1], [2, 1],
  ],
  L: [
    [2, 0], [0, 1], [1, 1], [2, 1],
  ],
};

const boardCanvas = document.getElementById("board");
const ctx = boardCanvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const startBtn = document.getElementById("startBtn");
const gameOverMsg = document.getElementById("gameOverMsg");

let grid, current, next, score, level, lines, dropInterval, dropTimer;
let running = false;
let paused = false;

function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  return {
    type,
    cells: SHAPES[type].map(([x, y]) => ({ x, y })),
    x: 3,
    y: 0,
  };
}

function rotatePiece(piece) {
  if (piece.type === "O") return piece.cells;
  const pivot = piece.cells[piece.type === "I" ? 1 : 1];
  return piece.cells.map(({ x, y }) => {
    const relX = x - pivot.x;
    const relY = y - pivot.y;
    return { x: pivot.x - relY, y: pivot.y + relX };
  });
}

function collides(cells, offX, offY) {
  return cells.some(({ x, y }) => {
    const nx = current.x + x + offX;
    const ny = current.y + y + offY;
    if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
    if (ny >= 0 && grid[ny][nx]) return true;
    return false;
  });
}

function lockPiece() {
  current.cells.forEach(({ x, y }) => {
    const gx = current.x + x;
    const gy = current.y + y;
    if (gy >= 0) grid[gy][gx] = COLORS[current.type];
  });
  clearLines();
  current = next;
  next = randomPiece();
  drawNext();
  if (collides(current.cells, 0, 0)) {
    gameOver();
  }
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (grid[y].every((cell) => cell)) {
      grid.splice(y, 1);
      grid.unshift(Array(COLS).fill(null));
      cleared++;
      y++;
    }
  }
  if (cleared > 0) {
    const points = [0, 100, 300, 500, 800][cleared] * level;
    score += points;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 80);
    updateStats();
  }
}

function updateStats() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

function draw() {
  ctx.fillStyle = "#0f0f1e";
  ctx.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (grid[y][x]) drawBlock(ctx, x, y, grid[y][x]);
    }
  }

  if (current) {
    current.cells.forEach(({ x, y }) => {
      const gy = current.y + y;
      if (gy >= 0) drawBlock(ctx, current.x + x, gy, COLORS[current.type]);
    });
  }
}

function drawBlock(context, x, y, color) {
  context.fillStyle = color;
  context.fillRect(x * BLOCK, y * BLOCK, BLOCK - 1, BLOCK - 1);
}

function drawNext() {
  nextCtx.fillStyle = "#0f0f1e";
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  next.cells.forEach(({ x, y }) => {
    nextCtx.fillStyle = COLORS[next.type];
    nextCtx.fillRect(x * 20 + 10, y * 20 + 10, 19, 19);
  });
}

function tick() {
  if (!collides(current.cells, 0, 1)) {
    current.y++;
  } else {
    lockPiece();
  }
  draw();
}

function loop() {
  if (!running || paused) return;
  tick();
  dropTimer = setTimeout(loop, dropInterval);
}

function move(dx) {
  if (!collides(current.cells, dx, 0)) {
    current.x += dx;
    draw();
  }
}

function softDrop() {
  if (!collides(current.cells, 0, 1)) {
    current.y++;
    score += 1;
    updateStats();
    draw();
  }
}

function hardDrop() {
  while (!collides(current.cells, 0, 1)) {
    current.y++;
    score += 2;
  }
  updateStats();
  lockPiece();
  draw();
}

function rotate() {
  const rotated = rotatePiece(current);
  const kicks = [0, -1, 1, -2, 2];
  for (const k of kicks) {
    if (!collides(rotated, k, 0)) {
      current.cells = rotated;
      current.x += k;
      draw();
      return;
    }
  }
}

function gameOver() {
  running = false;
  clearTimeout(dropTimer);
  gameOverMsg.classList.remove("hidden");
}

function startGame() {
  grid = emptyGrid();
  score = 0;
  level = 1;
  lines = 0;
  dropInterval = 1000;
  current = randomPiece();
  next = randomPiece();
  running = true;
  paused = false;
  gameOverMsg.classList.add("hidden");
  updateStats();
  drawNext();
  draw();
  clearTimeout(dropTimer);
  loop();
}

document.addEventListener("keydown", (e) => {
  if (!running) return;
  switch (e.key) {
    case "ArrowLeft":
      move(-1);
      break;
    case "ArrowRight":
      move(1);
      break;
    case "ArrowDown":
      softDrop();
      break;
    case "ArrowUp":
      rotate();
      break;
    case " ":
      e.preventDefault();
      hardDrop();
      break;
    case "p":
    case "P":
      paused = !paused;
      if (!paused) loop();
      break;
  }
});

startBtn.addEventListener("click", startGame);

grid = emptyGrid();
draw();
