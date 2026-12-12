
const $ = id => document.getElementById(id);

let expression = '';
let answer = 0;
let memory = 0;
let degrees = true;
let history = [];

function updateDisplay() {
  $('expression').textContent = expression || '0';
}

function insert(value) {
  if (['ERROR', 'FIGHT', 'FUCK YOU'].includes($('result').textContent)) {
    $('result').textContent = '0';
  }
  expression += value;
  updateDisplay();
}

function clearAll() {
  expression = '';
  $('result').textContent = '0';
  $('status').textContent = 'READY';
  updateDisplay();
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw Error();
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function calculate(source) {
  let s = source
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/\bAns\b/g, String(answer))
    .replace(/\bpi\b/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E');

  if (!/^[0-9+\-*/().,%!\sA-Za-z]+$/.test(s)) throw Error();

  s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  s = s.replace(/(\d+(?:\.\d+)?)!/g, 'factorial($1)');
  s = s.replace(/\^/g, '**');

  const toAngle = x => degrees ? x * Math.PI / 180 : x;
  const fromAngle = x => degrees ? x * 180 / Math.PI : x;

  const funcs = {
    sin: x => Math.sin(toAngle(x)),
    cos: x => Math.cos(toAngle(x)),
    tan: x => Math.tan(toAngle(x)),
    asin: x => fromAngle(Math.asin(x)),
    acos: x => fromAngle(Math.acos(x)),
    atan: x => fromAngle(Math.atan(x)),
    sqrt: Math.sqrt,
    log: Math.log10,
    ln: Math.log,
    abs: Math.abs
  };

  s = s.replace(/\b(sin|cos|tan|asin|acos|atan|sqrt|log|ln|abs)\b/g, 'funcs.$1');
  return Function('funcs', 'factorial', '"use strict";return (' + s + ')')(funcs, factorial);
}

function saveHistory(value) {
  history.unshift({ expression, value });
  history = history.slice(0, 12);

  const list = $('historyList');
  list.innerHTML = '';
  history.forEach(item => {
    const row = document.createElement('div');
    row.textContent = item.expression + ' = ' + item.value;
    list.appendChild(row);
  });
}

function calculateResult() {
  if (!expression.trim()) return;

  const normalized = expression.replace(/\s/g, '').replace(/×/g, '*').replace(/÷/g, '/');

  if (normalized === '1+1') {
    $('result').textContent = 'FIGHT';
    $('status').textContent = 'CALCULATION COMPLETE';
    saveHistory('FIGHT');
    return;
  }

  if (normalized === '1+2') {
    $('result').textContent = 'FUCK YOU';
    $('status').textContent = 'CALCULATION COMPLETE';
    saveHistory('FUCK YOU');
    return;
  }

  try {
    const value = calculate(expression);
    if (!Number.isFinite(value)) throw Error();

    answer = value;
    $('result').textContent = Number(value.toFixed(10)).toString();
    $('status').textContent = 'CALCULATION COMPLETE';

    if (Math.abs(value - 69) < 0.0000001) {
      $('rockOverlay').classList.add('show');
    }

    saveHistory($('result').textContent);
  } catch {
    $('result').textContent = 'ERROR';
    $('status').textContent = 'INVALID CALCULATION';
  }
}

document.querySelectorAll('[data-value]').forEach(button => {
  button.addEventListener('click', () => insert(button.dataset.value));
});

document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'clear') clearAll();
    if (action === 'delete') {
      expression = expression.slice(0, -1);
      updateDisplay();
    }
    if (action === 'equals') calculateResult();
    if (action === 'memory-add') memory += Number($('result').textContent) || 0;
    if (action === 'memory-recall') insert(String(memory));
    if (action === 'memory-clear') memory = 0;
  });
});

$('angleBtn').addEventListener('click', () => {
  degrees = !degrees;
  $('angleBtn').textContent = degrees ? 'DEG' : 'RAD';
});

document.addEventListener('keydown', event => {
  if (/^[0-9.+\-*/()%!]$/.test(event.key)) insert(event.key);
  if (event.key === 'Enter' || event.key === '=') calculateResult();
  if (event.key === 'Backspace') {
    expression = expression.slice(0, -1);
    updateDisplay();
  }
  if (event.key === 'Escape') clearAll();
});

document.querySelectorAll('[data-view]').forEach(tab => {
  tab.addEventListener('click', () => {
    const view = tab.dataset.view;
    $('calcView').classList.toggle('hidden', view !== 'calc');
    $('gameView').classList.toggle('hidden', view !== 'game');
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
  });
});

document.querySelectorAll('[data-close="rock"]').forEach(button => {
  button.addEventListener('click', () => $('rockOverlay').classList.remove('show'));
});

/* ENDGAME */

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');

const SIZE = 12;
const CELL = 30;
const GAME_SPEED = 350;

let iron;
let thanos;
let stones = [];
let collected = 0;
let direction = { x: 1, y: 0 };
let blast = null;
let fireCooldown = 0;
let slowTicks = 0;
let tick = null;
let gameRunning = false;

function randomCell() {
  return {
    x: Math.floor(Math.random() * SIZE),
    y: Math.floor(Math.random() * SIZE)
  };
}

function newStone() {
  let p;
  do {
    p = randomCell();
  } while (
    (iron && p.x === iron.x && p.y === iron.y) ||
    (thanos && p.x === thanos.x && p.y === thanos.y) ||
    stones.some(s => s.x === p.x && s.y === p.y)
  );
  return p;
}

function drawIronMan() {
  const x = iron.x * CELL;
  const y = iron.y * CELL;
  ctx.fillStyle = '#d71920';
  ctx.fillRect(x + 5, y + 4, 20, 23);
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(x + 9, y + 7, 12, 7);
  ctx.fillRect(x + 10, y + 18, 10, 5);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + 10, y + 9, 4, 2);
  ctx.fillRect(x + 16, y + 9, 4, 2);
}

function drawThanos() {
  const x = thanos.x * CELL;
  const y = thanos.y * CELL;
  ctx.fillStyle = '#7136a5';
  ctx.fillRect(x + 5, y + 4, 20, 23);
  ctx.fillStyle = '#e2b84d';
  ctx.fillRect(x + 8, y + 7, 14, 5);
  ctx.fillRect(x + 10, y + 19, 10, 5);
}

function drawStones() {
  const colors = ['#36d9ff', '#9c50ff', '#e94a55', '#54e078', '#f5c542', '#ff8b35'];
  stones.forEach((stone, i) => {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(stone.x * CELL + 15, stone.y * CELL + 15, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBlast() {
  if (!blast) return;
  ctx.fillStyle = '#ff7b19';
  ctx.beginPath();
  ctx.arc(blast.x * CELL + 15, blast.y * CELL + 15, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3a0';
  ctx.beginPath();
  ctx.arc(blast.x * CELL + 15, blast.y * CELL + 15, 5, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#07111f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#12334a';
  for (let i = 0; i <= SIZE; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(canvas.width, i * CELL);
    ctx.stroke();
  }

  drawStones();
  drawBlast();
  drawIronMan();
  drawThanos();
}

function moveToward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  if (Math.abs(dx) > Math.abs(dy)) {
    from.x += Math.sign(dx);
  } else if (dy !== 0) {
    from.y += Math.sign(dy);
  } else if (dx !== 0) {
    from.x += Math.sign(dx);
  }

  from.x = Math.max(0, Math.min(SIZE - 1, from.x));
  from.y = Math.max(0, Math.min(SIZE - 1, from.y));
}

function updateFireButton() {
  const button = $('fireButton');
  button.textContent = fireCooldown > 0 ? 'RECHARGING…' : 'FIRE REPULSOR';
  button.disabled = fireCooldown > 0 || !gameRunning;
}

function fireRepulsor() {
  if (!gameRunning || fireCooldown > 0 || blast) return;

  blast = {
    x: iron.x,
    y: iron.y,
    dx: direction.x,
    dy: direction.y
  };

  fireCooldown = 6;
  updateFireButton();
  draw();
}

function moveBlast() {
  if (!blast) return;

  blast.x += blast.dx;
  blast.y += blast.dy;

  if (blast.x === thanos.x && blast.y === thanos.y) {
    slowTicks = 12;
    blast = null;
    return;
  }

  if (
    blast.x < 0 || blast.x >= SIZE ||
    blast.y < 0 || blast.y >= SIZE
  ) blast = null;
}

function step() {
  if (!gameRunning) return;

  iron.x = Math.max(0, Math.min(SIZE - 1, iron.x + direction.x));
  iron.y = Math.max(0, Math.min(SIZE - 1, iron.y + direction.y));

  if (stones.length && slowTicks <= 0) moveToward(thanos, stones[0]);

  moveBlast();

  if (fireCooldown > 0) fireCooldown--;
  if (slowTicks > 0) slowTicks--;

  if (iron.x === thanos.x && iron.y === thanos.y) {
    endGame(true);
    return;
  }

  if (stones.length && iron.x === stones[0].x && iron.y === stones[0].y) {
    stones.shift();
    collected++;
    if (collected < 6) stones.push(newStone());
  }

  if (stones.length && thanos.x === stones[0].x && thanos.y === stones[0].y) {
    stones.shift();
    if (collected < 6) stones.push(newStone());
  }

  $('stoneCount').textContent = collected + ' / 6';

  if (collected >= 6) {
    endGame(true);
    return;
  }

  if (!stones.length) {
    endGame(false);
    return;
  }

  updateFireButton();
  draw();
}

function endGame(won) {
  gameRunning = false;
  clearInterval(tick);
  updateFireButton();

  $('gameOver').classList.add('show');
  $('snapScene').classList.toggle('hidden', won);
  $('rdjScene').classList.add('hidden');
  $('ironWinScene').classList.toggle('hidden', !won);

  if (!won) {
    $('gameMessage')?.textContent = 'I AM INEVITABLE.';
    setTimeout(() => {
      $('snapScene').classList.add('hidden');
      $('rdjScene').classList.remove('hidden');
    }, 1900);
  }
}

function startGame() {
  clearInterval(tick);

  iron = { x: 1, y: 1 };
  thanos = { x: 10, y: 10 };
  direction = { x: 1, y: 0 };
  stones = [];
  collected = 0;
  blast = null;
  fireCooldown = 0;
  slowTicks = 0;

  for (let i = 0; i < 6; i++) stones.push(newStone());

  gameRunning = true;
  $('gameOver').classList.remove('show');
  $('snapScene').classList.remove('hidden');
  $('rdjScene').classList.add('hidden');
  $('ironWinScene').classList.add('hidden');
  $('stoneCount').textContent = '0 / 6';

  updateFireButton();
  draw();

  tick = setInterval(step, GAME_SPEED);
}

$('startGame').addEventListener('click', startGame);
$('playAgain').addEventListener('click', startGame);
$('closeGameOver').addEventListener('click', () => {
  $('gameOver').classList.remove('show');
});
$('fireButton').addEventListener('click', fireRepulsor);

document.querySelectorAll('[data-dir]').forEach(button => {
  button.addEventListener('click', () => {
    const dir = button.dataset.dir;
    if (dir === 'up') direction = { x: 0, y: -1 };
    if (dir === 'down') direction = { x: 0, y: 1 };
    if (dir === 'left') direction = { x: -1, y: 0 };
    if (dir === 'right') direction = { x: 1, y: 0 };
  });
});

document.addEventListener('keydown', event => {
  if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') direction = { x: 0, y: -1 };
  if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') direction = { x: 0, y: 1 };
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') direction = { x: -1, y: 0 };
  if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') direction = { x: 1, y: 0 };

  if (event.code === 'Space') {
    event.preventDefault();
    fireRepulsor();
  }
});

updateDisplay();
draw();
