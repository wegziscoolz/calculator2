
'use strict';

const $ = id => document.getElementById(id);

/* ================ CALCULATOR ================ */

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
  if (!Number.isInteger(n) || n < 0 || n > 170) throw Error('Invalid factorial');

  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function calculate(source) {
  let s = source
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-');

  s = s.replace(/\bAns\b/g, '(' + answer + ')');
  s = s.replace(/\bpi\b/g, 'Math.PI');
  s = s.replace(/\be\b/g, 'Math.E');

  if (!/^[0-9+\-*/().,%!\sA-Za-z]+$/.test(s)) {
    throw Error('Invalid characters');
  }

  s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

  let previous;

  do {
    previous = s;
    s = s.replace(/(\d+(?:\.\d+)?|\([^()]*\))!/g, 'factorial($1)');
  } while (previous !== s);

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

  s = s.replace(
    /\b(sin|cos|tan|asin|acos|atan|sqrt|log|ln|abs)\b/g,
    'funcs.$1'
  );

  if (!/^[0-9+\-*/().,\sA-Za-z]*$/.test(s)) {
    throw Error('Invalid expression');
  }

  return Function(
    'funcs',
    'factorial',
    '"use strict"; return (' + s + ');'
  )(funcs, factorial);
}

function saveHistory(label, value) {
  calcHistory.unshift(label + ' = ' + value);
  calcHistory = calcHistory.slice(0, 10);

  const list = $('historyList');
  list.replaceChildren();

  calcHistory.forEach(item => {
    const row = document.createElement('div');
    row.textContent = item;
    list.appendChild(row);
  });
}

function calculateResult() {
  if (!expression.trim()) return;

  const normalized = expression.replace(/\s/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-');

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

    if (!Number.isFinite(value)) throw Error('Not a number');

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

/* Calculator buttons */

document.querySelectorAll('[data-value]').forEach(button => {
  button.addEventListener('click', () => {
    insert(button.dataset.value);
  });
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

$('rockOverlay').querySelector('[data-close="rock"]')
  .addEventListener('click', () => {
    $('rockOverlay').classList.remove('show');
  });

/* ================ PAGE TABS ================ */

document.querySelectorAll('[data-view]').forEach(tab => {
  tab.addEventListener('click', () => {
    const view = tab.dataset.view;

    $('calcView').classList.toggle('hidden', view !== 'calc');
    $('gameView').classList.toggle('hidden', view !== 'game');

    document.querySelectorAll('.tab').forEach(item => {
      item.classList.toggle('active', item === tab);
    });

    if (view === 'game') drawGame();
  });
});

/* ================ ENDGAME ================ */

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');

const CELLS = 12;
const CELL = 30;
const GAME_SPEED = 500;

let iron = { x: 1, y: 1 };
let thanos = { x: 10, y: 10 };
let stones = [];

let ironScore = 0;
let thanosScore = 0;

let direction = { x: 1, y: 0 };
let gameTimer = null;
let gameRunning = false;
let endTimer = null;
let gameTick = 0;

/* Character image attempts.
   If an image cannot load, the game draws a fallback character. */

const ironImage = new Image();
const thanosImage = new Image();

ironImage.onload = drawGame;
ironImage.onerror = drawGame;
thanosImage.onload = drawGame;
thanosImage.onerror = drawGame;

ironImage.src =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Iron_man.JPG';

thanosImage.src =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Thanos.png';

function same(a, b) {
  return a.x === b.x && a.y === b.y;
}

function randomSpot() {
  let p;
  let attempts = 0;

  do {
    p = {
      x: Math.floor(Math.random() * CELLS),
      y: Math.floor(Math.random() * CELLS)
    };

    attempts++;
  } while (
    attempts < 500 &&
    (
      same(p, iron) ||
      same(p, thanos) ||
      stones.some(stone => same(stone, p))
    )
  );

  return p;
}

function drawFallbackIron(x, y) {
  ctx.fillStyle = '#b51d2a';
  ctx.fillRect(x + 5, y + 9, 20, 17);

  ctx.fillStyle = '#e9b83d';
  ctx.fillRect(x + 7, y + 3, 16, 12);

  ctx.fillStyle = '#fff4b0';
  ctx.fillRect(x + 9, y + 8, 5, 2);
  ctx.fillRect(x + 16, y + 8, 5, 2);

  ctx.fillStyle = '#f3d66b';
  ctx.fillRect(x + 12, y + 16, 6, 5);
}

function drawFallbackThanos(x, y) {
  ctx.fillStyle = '#60328c';
  ctx.fillRect(x + 5, y + 10, 20, 16);

  ctx.fillStyle = '#9a67c4';
  ctx.fillRect(x + 7, y + 3, 16, 14);

  ctx.fillStyle = '#e4bd58';
  ctx.fillRect(x + 8, y + 8, 14, 4);
}

function drawCharacter(img, position, fallback) {
  const x = position.x * CELL;
  const y = position.y * CELL;

  ctx.save();

  ctx.beginPath();
  ctx.rect(x + 2, y + 2, 26, 26);
  ctx.clip();

  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x + 2, y + 2, 26, 26);
  } else {
    fallback(x, y);
  }

  ctx.restore();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, 26, 26);
}

function drawGame() {
  if (!ctx) return;

  ctx.clearRect(0, 0, 360, 360);

  ctx.fillStyle = '#07111f';
  ctx.fillRect(0, 0, 360, 360);

  ctx.strokeStyle = '#15364b';
  ctx.lineWidth = 1;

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

  const colors = [
    '#35d9ff',
    '#a35bff',
    '#f04b58',
    '#4fe078',
    '#ffd34e',
    '#ff8c35'
  ];

  stones.forEach((stone, i) => {
    ctx.fillStyle = colors[i % colors.length];

    ctx.beginPath();
    ctx.arc(
      stone.x * CELL + 15,
      stone.y * CELL + 15,
      8,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });

  drawCharacter(ironImage, iron, drawFallbackIron);
  drawCharacter(thanosImage, thanos, drawFallbackThanos);
}

function updateScores() {
  $('stoneCount').textContent = ironScore + ' / 6';
  $('thanosCount').textContent = thanosScore + ' / 6';
}

function aim(dir) {
  if (dir === 'up') direction = { x: 0, y: -1 };
  if (dir === 'down') direction = { x: 0, y: 1 };
  if (dir === 'left') direction = { x: -1, y: 0 };
  if (dir === 'right') direction = { x: 1, y: 0 };
}

function moveThanos() {
  if (!stones.length) return;

  let target = stones[0];
  let bestDistance = Infinity;

  stones.forEach(stone => {
    const distance =
      Math.abs(stone.x - thanos.x) +
      Math.abs(stone.y - thanos.y);

    if (distance < bestDistance) {
      bestDistance = distance;
      target = stone;
    }
  });

  const dx = target.x - thanos.x;
  const dy = target.y - thanos.y;

  if (Math.abs(dx) > Math.abs(dy)) {
    thanos.x += Math.sign(dx);
  } else if (dy !== 0) {
    thanos.y += Math.sign(dy);
  } else if (dx !== 0) {
    thanos.x += Math.sign(dx);
  }
}

function collectStones() {
  let index = stones.findIndex(stone => same(stone, iron));

  if (index !== -1) {
    stones.splice(index, 1);
    ironScore++;
    stones.push(randomSpot());
  }

  index = stones.findIndex(stone => same(stone, thanos));

  if (index !== -1) {
    stones.splice(index, 1);
    thanosScore++;
    stones.push(randomSpot());
  }

  updateScores();
}

function showEndgame(ironWon) {
  gameRunning = false;

  clearInterval(gameTimer);
  clearTimeout(endTimer);

  gameTimer = null;

  $('gameOver').classList.add('show');

  $('snapScene').classList.toggle('hidden', ironWon);
  $('rdjScene').classList.add('hidden');
  $('ironWinScene').classList.toggle('hidden', !ironWon);

  if (!ironWon) {
    endTimer = setTimeout(() => {
      $('snapScene').classList.add('hidden');
      $('rdjScene').classList.remove('hidden');
    }, 1800);
  }
}

function gameStep() {
  if (!gameRunning) return;

  gameTick++;

  iron.x = (iron.x + direction.x + CELLS) % CELLS;
  iron.y = (iron.y + direction.y + CELLS) % CELLS;

  /* Thanos moves once every two turns. */
  if (gameTick % 2 === 0) {
    moveThanos();
  }

  collectStones();
  drawGame();

  if (ironScore >= 6) {
    showEndgame(true);
    return;
  }

  if (thanosScore >= 6) {
    showEndgame(false);
  }
}

function startGame() {
  clearInterval(gameTimer);
  clearTimeout(endTimer);

  iron = { x: 1, y: 1 };
  thanos = { x: 10, y: 10 };

  stones = [];
  ironScore = 0;
  thanosScore = 0;
  gameTick = 0;

  direction = { x: 1, y: 0 };

  for (let i = 0; i < 6; i++) {
    stones.push(randomSpot());
  }

  gameRunning = true;

  $('gameOver').classList.remove('show');
  $('snapScene').classList.add('hidden');
  $('rdjScene').classList.add('hidden');
  $('ironWinScene').classList.add('hidden');

  updateScores();
  drawGame();

  gameTimer = setInterval(gameStep, GAME_SPEED);
}

$('startGame').addEventListener('click', startGame);
$('playAgain').addEventListener('click', startGame);

$('closeGameOver').addEventListener('click', () => {
  $('gameOver').classList.remove('show');
  clearTimeout(endTimer);
});

document.querySelectorAll('[data-dir]').forEach(button => {
  button.addEventListener('click', () => {
    aim(button.dataset.dir);
  });
});

/* Keyboard controls */

document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();

  if (!$('gameView').classList.contains('hidden')) {
    if (
      ['arrowup', 'arrowdown', 'arrowleft', 'arrowright',
       'w', 'a', 's', 'd'].includes(key)
    ) {
      event.preventDefault();
    }

    if (key === 'arrowup' || key === 'w') aim('up');
    if (key === 'arrowdown' || key === 's') aim('down');
    if (key === 'arrowleft' || key === 'a') aim('left');
    if (key === 'arrowright' || key === 'd') aim('right');

    return;
  }

  if (
    $('rockOverlay').classList.contains('show') ||
    $('gameOver').classList.contains('show')
  ) {
    if (key === 'escape') {
      $('rockOverlay').classList.remove('show');
      $('gameOver').classList.remove('show');
    }
    return;
  }

  if (/^[0-9.+\-*/()%!]$/.test(event.key)) {
    insert(event.key);
  } else if (key === 'enter' || key === '=') {
    calculateResult();
  } else if (key === 'backspace') {
    expression = expression.slice(0, -1);
    updateDisplay();
  } else if (key === 'escape') {
    clearAll();
  }
});

/* Initial setup */

updateDisplay();
updateScores();
drawGame();
