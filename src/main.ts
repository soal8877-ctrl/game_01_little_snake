import "./style.css";

const GRID = 20;
const TICK_MS = 110;
const STORAGE_KEY = "snake-high-score";

type Dir = { x: number; y: number };
type Cell = { x: number; y: number };

const DIR_UP: Dir = { x: 0, y: -1 };
const DIR_DOWN: Dir = { x: 0, y: 1 };
const DIR_LEFT: Dir = { x: -1, y: 0 };
const DIR_RIGHT: Dir = { x: 1, y: 0 };

function opposite(a: Dir, b: Dir): boolean {
  return a.x === -b.x && a.y === -b.y;
}

function cellKey(c: Cell): string {
  return `${c.x},${c.y}`;
}

function randomEmptyCell(occupied: Set<string>): Cell {
  let cell: Cell;
  do {
    cell = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID),
    };
  } while (occupied.has(cellKey(cell)));
  return cell;
}

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <div class="game">
    <header class="game__header">
      <div>
        <h1 class="game__title">Змейка</h1>
        <p class="game__subtitle">Съедай яблоки, не врежься в стены и себя</p>
      </div>
      <div class="scores">
        <div class="scores__row">Счёт <strong id="score">0</strong></div>
        <div class="scores__row">Рекорд <strong id="best">0</strong></div>
      </div>
    </header>
    <div class="canvas-wrap" id="canvas-wrap">
      <canvas id="canvas" width="${GRID * 16}" height="${GRID * 16}"></canvas>
      <div class="overlay overlay--visible" id="overlay-start">
        <h2>Готов?</h2>
        <p>Стрелки или WASD. На телефоне — свайп по полю.</p>
        <button type="button" class="btn" id="btn-start">Играть</button>
      </div>
      <div class="overlay" id="overlay-over">
        <h2>Игра окончена</h2>
        <p id="over-msg"></p>
        <button type="button" class="btn" id="btn-restart">Ещё раз</button>
      </div>
    </div>
    <p class="hint"><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> или <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Пробел</kbd> пауза</p>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!;
const ctx = canvas.getContext("2d")!;
const scoreEl = document.querySelector<HTMLSpanElement>("#score")!;
const bestEl = document.querySelector<HTMLSpanElement>("#best")!;
const overlayStart = document.querySelector<HTMLDivElement>("#overlay-start")!;
const overlayOver = document.querySelector<HTMLDivElement>("#overlay-over")!;
const overMsg = document.querySelector<HTMLParagraphElement>("#over-msg")!;
const canvasWrap = document.querySelector<HTMLDivElement>("#canvas-wrap")!;

const cellPx = canvas.width / GRID;

let snake: Cell[] = [];
let dir: Dir = DIR_RIGHT;
let nextDir: Dir = DIR_RIGHT;
let food: Cell = { x: 0, y: 0 };
let score = 0;
let best = Number(localStorage.getItem(STORAGE_KEY) ?? 0) || 0;
let running = false;
let paused = false;
let loopId = 0;

bestEl.textContent = String(best);

function setBest(): void {
  if (score > best) {
    best = score;
    localStorage.setItem(STORAGE_KEY, String(best));
    bestEl.textContent = String(best);
  }
}

function resetGame(): void {
  const mid = Math.floor(GRID / 2);
  snake = [
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
    { x: mid - 3, y: mid },
  ];
  dir = DIR_RIGHT;
  nextDir = DIR_RIGHT;
  score = 0;
  scoreEl.textContent = "0";
  const occupied = new Set(snake.map(cellKey));
  food = randomEmptyCell(occupied);
  paused = false;
}

function draw(): void {
  ctx.fillStyle = "#0a0e14";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#1a2332";
  ctx.lineWidth = 1;
  for (let i = 0; i <= GRID; i++) {
    const p = i * cellPx;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(canvas.width, p);
    ctx.stroke();
  }

  ctx.fillStyle = "#f87171";
  const pad = cellPx * 0.15;
  ctx.beginPath();
  ctx.arc(
    food.x * cellPx + cellPx / 2,
    food.y * cellPx + cellPx / 2,
    cellPx / 2 - pad,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  snake.forEach((seg, i) => {
    ctx.fillStyle = i === 0 ? "#5eead4" : "#3dd68c";
    const inset = cellPx * 0.08;
    ctx.fillRect(
      seg.x * cellPx + inset,
      seg.y * cellPx + inset,
      cellPx - inset * 2,
      cellPx - inset * 2,
    );
    if (i === 0) {
      ctx.fillStyle = "#0f1419";
      const eye = cellPx * 0.12;
      const ex = seg.x * cellPx + cellPx * 0.65;
      const ey = seg.y * cellPx + cellPx * 0.35;
      ctx.fillRect(ex, ey, eye, eye);
      ctx.fillRect(ex, ey + eye * 1.4, eye, eye);
    }
  });

  if (paused && running) {
    ctx.fillStyle = "#0a0e14aa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#e8eef5";
    ctx.font = `bold ${cellPx * 1.2}px Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Пауза", canvas.width / 2, canvas.height / 2);
  }
}

function tick(): void {
  if (!running || paused) return;

  if (!opposite(nextDir, dir)) {
    dir = nextDir;
  }

  const head = snake[0]!;
  const newHead: Cell = { x: head.x + dir.x, y: head.y + dir.y };

  if (
    newHead.x < 0 ||
    newHead.x >= GRID ||
    newHead.y < 0 ||
    newHead.y >= GRID
  ) {
    gameOver();
    return;
  }

  const willGrow =
    newHead.x === food.x && newHead.y === food.y;
  const bodyToCheck = willGrow ? snake : snake.slice(0, -1);
  if (bodyToCheck.some((s) => s.x === newHead.x && s.y === newHead.y)) {
    gameOver();
    return;
  }

  snake.unshift(newHead);

  if (willGrow) {
    score += 1;
    scoreEl.textContent = String(score);
    const occupied = new Set(snake.map(cellKey));
    food = randomEmptyCell(occupied);
  } else {
    snake.pop();
  }

  draw();
}

function gameOver(): void {
  running = false;
  window.clearInterval(loopId);
  setBest();
  overMsg.textContent =
    score > 0
      ? `Твой счёт: ${score}. Рекорд: ${best}.`
      : "Попробуй ещё раз!";
  overlayOver.classList.add("overlay--visible");
  draw();
}

function startGame(): void {
  overlayStart.classList.remove("overlay--visible");
  overlayOver.classList.remove("overlay--visible");
  resetGame();
  running = true;
  draw();
  window.clearInterval(loopId);
  loopId = window.setInterval(tick, TICK_MS);
}

document.querySelector("#btn-start")!.addEventListener("click", startGame);
document.querySelector("#btn-restart")!.addEventListener("click", startGame);

const keyToDir: Record<string, Dir> = {
  ArrowUp: DIR_UP,
  ArrowDown: DIR_DOWN,
  ArrowLeft: DIR_LEFT,
  ArrowRight: DIR_RIGHT,
  w: DIR_UP,
  W: DIR_UP,
  s: DIR_DOWN,
  S: DIR_DOWN,
  a: DIR_LEFT,
  A: DIR_LEFT,
  d: DIR_RIGHT,
  D: DIR_RIGHT,
};

window.addEventListener("keydown", (e) => {
  const d = keyToDir[e.key];
  if (d) {
    e.preventDefault();
    if (!opposite(d, dir)) nextDir = d;
    return;
  }
  if (e.key === " " && running) {
    e.preventDefault();
    paused = !paused;
    draw();
  }
});

let touchStart: { x: number; y: number } | null = null;

canvasWrap.addEventListener(
  "touchstart",
  (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    touchStart = { x: t.clientX, y: t.clientY };
  },
  { passive: true },
);

canvasWrap.addEventListener(
  "touchend",
  (e) => {
    if (!touchStart || !running) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    const min = 24;
    if (Math.abs(dx) < min && Math.abs(dy) < min) return;

    let d: Dir;
    if (Math.abs(dx) > Math.abs(dy)) {
      d = dx > 0 ? DIR_RIGHT : DIR_LEFT;
    } else {
      d = dy > 0 ? DIR_DOWN : DIR_UP;
    }
    if (!opposite(d, dir)) nextDir = d;
  },
  { passive: true },
);

draw();