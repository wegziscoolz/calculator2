
'use strict';

const $ = id => document.getElementById(id);

let expression = '';
let answer = 0;
let memory = 0;
let degrees = true;
let calcHistory = [];

function updateDisplay() {
  $('expression').textContent = expression || '0';
}

function insert(value) {
  if (['ERROR', 'FIGHT', 'FUCK YOU'].includes($('result').textContent)) {
    $('result').textContent = '0';
  }
  expression += value;
  $('status').textContent = 'READY';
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
  let out = 1;
  for (let i = 2; i <= n; i++) out *= i;
  return out;
}

function calculate(source) {
  let s = source
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi');

  s = s.replace(/\bAns\b/g, '(' + String(answer) + ')');
  s = s.replace(/\bpi\b/g, 'Math.PI').replace(/\be\b/g, 'Math.E');

  if (!/^[0-9+\-*/().,%!\sA-Za-z]+$/.test(s)) throw Error();

  s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

  let old;
  do {
    old = s;
    s = s.replace(/(\d+(?:\.\d+)?|\([^()]*\))!/g, 'factorial($1)');
  } while (old !== s);

  s = s.replace(/\^/g, '**');

  const toRad = n => degrees ? n * Math.PI / 180 : n;
  const fromRad = n => degrees ? n * 180 / Math.PI : n;

  const funcs = {
    sin: n => Math.sin(toRad(n)),
    cos: n => Math.cos(toRad(n)),
    tan: n => Math.tan(toRad(n)),
    asin: n => fromRad(Math.asin(n)),
    acos: n => fromRad(Math.acos(n)),
    atan: n => fromRad(Math.atan(n)),
    sqrt: Math.sqrt,
    log: Math.log10,
    ln: Math.log,
    abs: Math.abs
  };

  s = s.replace(/\b(sin|cos|tan|asin|acos|atan|sqrt|log|ln|abs)\b/g, 'funcs.$1');

  if (!/^[0-9+\-*/().,\sA-Za-z]*$/.test(s)) throw Error();

  return Function('funcs', 'factorial', '"use strict"; return (' + s + ');')(funcs, factorial);
}

function saveHistory(label, value) {
  calcHistory.unshift(label + ' = ' + value);
  calcHistory = calcHistory.slice(0, 10);

  const list = $('historyList');
  list.replaceChildren();

  calcHistory.forEach(line => {
    const row = document.createElement('div');
    row.textContent = line;
    list.appendChild(row);
  });
}

function calculateResult() {
  if (!expression.trim()) return;

  const normalized = expression.replace(/\s/g, '')
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

  if (normalized === '1+1') {
    $('result').textContent = 'FIGHT';
    $('status').textContent = 'CALCULATION COMPLETE';
    saveHistory(expression, 'FIGHT');
    return;
  }

  if (normalized === '1+2') {
    $('result').textContent = 'FUCK YOU';
    $('status').textContent = 'CALCULATION COMPLETE';
    saveHistory(expression, 'FUCK YOU');
    return;
  }

  try {
    const value = calculate(expression);
    if (!Number.isFinite(value)) throw Error();

    answer = value;
    const shown = String(Number(value.toFixed(10)));

    $('result').textContent = shown;
    $('status').textContent = 'CALCULATION COMPLETE';
    saveHistory(expression, shown);

    if (Math.abs(value - 69) < 1e-9) {
      $('rockOverlay').classList.add('show');
    }
  } catch (error) {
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

    if (action === 'memory-add') {
      const n = Number($('result').textContent);
      if (Number.isFinite(n)) memory += n;
    }

    if (action === 'memory-recall') insert(String(memory));
    if (action === 'memory-clear') memory = 0;
  });
});

$('angleBtn').addEventListener('click', () => {
  degrees = !degrees;
  $('angleBtn').textContent = degrees ? 'DEG' : 'RAD';
});

document.addEventListener('keydown', event => {
  if ($('rockOverlay').classList.contains('show') ||
      $('gameOver').classList.contains('show')) {
    if (event.key === 'Escape') {
      $('rockOverlay').classList.remove('show');
      $('gameOver').classList.remove('show');
    }
    return;
  }

  if (/^[0-9.+\-*/()%!]$/.test(event.key)) insert(event.key);
  else if (event.key === 'Enter' || event.key === '=') calculateResult();
  else if (event.key === 'Backspace') {
    expression = expression.slice(0, -1);
    updateDisplay();
  }
  else if (event.key === 'Escape') clearAll();
});

document.querySelectorAll('[data-view]').forEach(tab => {
  tab.addEventListener('click', () => {
    const view = tab.dataset.view;
    $('calcView').classList.toggle('hidden', view !== 'calc');
    $('gameView').classList.toggle('hidden', view !== 'game');

    document.querySelectorAll('.tab').forEach(t => {
      t.classList.toggle('active', t === tab);
    });

    if (view === 'game') drawGame();
  });
});

document.querySelector('[data-close="rock"]').addEventListener('click', () => {
  $('rockOverlay').classList.remove('show');
});

/* ENDGAME GAME */

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const CELLS = 12;
const CELL = 30;
const GAME_SPEED = 500;

let iron = {x: 1, y: 1};
let thanos = {x: 10, y: 10};
let stones = [];
let ironScore = 0;
let thanosScore = 0;
let direction = {x: 1, y: 0};
let projectile = null;
let fireCooldown = 0;
let slowTicks = 0;
let gameTimer = null;
let gameRunning = false;
let endTimer = null;

function same(a, b) {
  return a.x === b.x && a.y === b.y;
}

function randomSpot() {
  let p;
  let tries = 0;

  do {
    p = {
      x: Math.floor(Math.random() * CELLS),
      y: Math.floor(Math.random() * CELLS)
    };
    tries++;
  } while (
    tries < 500 &&
    (same(p, iron) || same(p, thanos) || stones.some(s => same(s, p)))
  );

  return p;
}

function drawIronSprite() {
  const x = iron.x * CELL;
  const y = iron.y * CELL;

  ctx.fillStyle = '#b51d2a';
  ctx.fillRect(x + 6, y + 9, 18, 17);

  ctx.fillStyle = '#e9b83d';
  ctx.fillRect(x + 7, y + 3, 16, 12);

  ctx.fillStyle = '#fff4b0';
  ctx.fillRect(x + 9, y + 8, 5, 2);
  ctx.fillRect(x + 16, y + 8, 5, 2);

  ctx.fillStyle = '#f3d66b';
  ctx.fillRect(x + 12, y + 16, 6, 5);
}

function drawThanosSprite() {
  const x = thanos.x * CELL;
  const y = thanos.y * CELL;

  ctx.fillStyle = '#60328c';
  ctx.fillRect(x + 5, y + 10, 20, 16);

  ctx.fillStyle = '#9a67c4';
  ctx.fillRect(x + 7, y + 3, 16, 14);

  ctx.fillStyle = '#e4bd58';
  ctx.fillRect(x + 8, y + 8, 14, 4);
}

function drawGame() {
  ctx.clearRect(0, 0, 360, 360);
  ctx.fillStyle = '#07111f';
  ctx.fillRect(0, 0, 360, 360);

  ctx.strokeStyle = '#15364b';

  for (let i = 0; i <= CELLS; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, 360);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(360, i * CELL);
    ctx.stroke();
  }

  const colors = ['#35d9ff', '#a35bff', '#f04b58', '#4fe078', '#ffd34e', '#ff8c35'];

  stones.forEach((p, i) => {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(p.x * CELL + 15, p.y * CELL + 15, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  if (projectile) {
    ctx.fillStyle = '#ff791b';
    ctx.beginPath();
    ctx.arc(projectile.x * CELL + 15, projectile.y * CELL + 15, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  drawIronSprite();
  drawThanosSprite();
}

function updateScores() {
  $('stoneCount').textContent = ironScore + ' / 6';
  $('thanosCount').textContent = thanosScore + ' / 6';
}

function updateFireButton() {
  $('fireButton').disabled = !gameRunning || fireCooldown > 0;
  $('fireButton').textContent = fireCooldown > 0 ? 'RECHARGING…' : 'FIRE REPULSOR';
}

function aim(d) {
  if (d === 'up') direction = {x: 0, y: -1};
  if (d === 'down') direction = {x: 0, y: 1};
  if (d === 'left') direction = {x: -1, y: 0};
  if (d === 'right') direction = {x: 1, y: 0};
}

function fireRepulsor() {
  if (!gameRunning || fireCooldown > 0 || projectile) return;

  projectile = {
    x: iron.x + direction.x,
    y: iron.y + direction.y,
    dx: direction.x,
    dy: direction.y
  };

  fireCooldown = 5;

  if (projectile.x < 0 || projectile.x >= CELLS ||
      projectile.y < 0 || projectile.y >= CELLS) {
    projectile = null;
  }

  updateFireButton();
  drawGame();
}

function moveThanos() {
  if (slowTicks > 0) {
    slowTicks--;
    return;
  }

  if (!stones.length) return;

  const target = stones.reduce((best, p) => {
    const d = Math.abs(p.x - thanos.x) + Math.abs(p.y - thanos.y);
    return !best || d < best.d ? {p, d} : best;
  }, null).p;

  const dx = target.x - thanos.x;
  const dy = target.y - thanos.y;

  if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
    thanos.x += Math.sign(dx);
  } else if (dy !== 0) {
    thanos.y += Math.sign(dy);
  } else if (dx !== 0) {
    thanos.x += Math.sign(dx);
  }
}

function moveProjectile() {
  if (!projectile) return;

  projectile.x += projectile.dx;
  projectile.y += projectile.dy;

  if (same(projectile, thanos)) {
    slowTicks = 9;
    projectile = null;
    return;
  }

  if (projectile.x < 0 || projectile.x >= CELLS ||
      projectile.y < 0 || projectile.y >= CELLS) {
    projectile = null;
  }
}

function collectStones() {
  let i = stones.findIndex(p => same(p, iron));

  if (i !== -1) {
    stones.splice(i, 1);
    ironScore++;
  }

  i = stones.findIndex(p => same(p, thanos));

  if (i !== -1) {
    stones.splice(i, 1);
    thanosScore++;
  }
}

function showEndgame(won) {
  gameRunning = false;
  clearInterval(gameTimer);
  gameTimer = null;
  updateFireButton();
  clearTimeout(endTimer);

  $('gameOver').classList.add('show');
  $('snapScene').classList.toggle('hidden', won);
  $('rdjScene').classList.add('hidden');
  $('ironWinScene').classList.toggle('hidden', !won);

  if (!won) {
    endTimer = setTimeout(() => {
      $('snapScene').classList.add('hidden');
      $('rdjScene').classList.remove('hidden');
    }, 1800);
  }
}

function gameStep() {
  if (!gameRunning) return;

  iron.x = (iron.x + direction.x + CELLS) % CELLS;
  iron.y = (iron.y + direction.y + CELLS) % CELLS;

  moveThanos();
  moveProjectile();
  collectStones();

  if (fireCooldown > 0) fireCooldown--;

  updateScores();
  updateFireButton();
  drawGame();

  if (ironScore >= 6) {
    showEndgame(true);
    return;
  }

  if (thanosScore >= 6) showEndgame(false);
}

function startGame() {
  clearInterval(gameTimer);
  clearTimeout(endTimer);

  iron = {x: 1, y: 1};
  thanos = {x: 10, y: 10};
  stones = [];
  ironScore = 0;
  thanosScore = 0;
  direction = {x: 1, y: 0};
  projectile = null;
  fireCooldown = 0;
  slowTicks = 0;

  for (let i = 0; i < 6; i++) stones.push(randomSpot());

  gameRunning = true;

  $('gameOver').classList.remove('show');
  $('snapScene').classList.add('hidden');
  $('rdjScene').classList.add('hidden');
  $('ironWinScene').classList.add('hidden');

  updateScores();
  updateFireButton();
  drawGame();

  gameTimer = setInterval(gameStep, GAME_SPEED);
}

$('startGame').addEventListener('click', startGame);
$('playAgain').addEventListener('click', startGame);

$('closeGameOver').addEventListener('click', () => {
  $('gameOver').classList.remove('show');
  clearTimeout(endTimer);
});

$('fireButton').addEventListener('click', fireRepulsor);

document.querySelectorAll('[data-dir]').forEach(button => {
  button.addEventListener('click', () => aim(button.dataset.dir));
});

document.addEventListener('keydown', event => {
  if ($('gameView').classList.contains('hidden')) return;

  const key = event.key.toLowerCase();

  if (key === 'arrowup' || key === 'w') {
    event.preventDefault();
    aim('up');
  } else if (key === 'arrowdown' || key === 's') {
    event.preventDefault();
    aim('down');
  } else if (key === 'arrowleft' || key === 'a') {
    event.preventDefault();
    aim('left');
  } else if (key === 'arrowright' || key === 'd') {
    event.preventDefault();
    aim('right');
  } else if (event.code === 'Space') {
    event.preventDefault();
    fireRepulsor();
  }
});

updateDisplay();
updateScores();
drawGame();
