(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const expressionEl = $('expression');
  const resultEl = $('result');
  const statusEl = $('status');

  let expression = '';
  let answer = 0;
  let memory = 0;
  let degrees = true;
  let history = [];

  function insert(value) {
    if (['ERROR', 'FIGHT', 'FUCK YOU'].includes(resultEl.textContent)) {
      resultEl.textContent = '0';
    }
    expression += value;
    expressionEl.textContent = expression;
  }

  function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) {
      throw Error('Factorial range');
    }
    let v = 1;
    for (let i = 2; i <= n; i++) v *= i;
    return v;
  }

  function evaluate(source) {
    let s = source.replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi');

    if (!/^[0-9+\-*/().,%!\sA-Za-zπ√×÷−]+$/.test(source)) {
      throw Error('Invalid input');
    }

    s = s.replace(/\bAns\b/g, `(${answer})`)
      .replace(/\bpi\b/g, String(Math.PI))
      .replace(/\be\b/g, String(Math.E));

    s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
      .replace(/(\d+(?:\.\d+)?)!/g, 'fact($1)')
      .replace(/\^/g, '**');

    const toRad = x => degrees ? x * Math.PI / 180 : x;
    const fromRad = x => degrees ? x * 180 / Math.PI : x;

    const funcs = {
      sin: x => Math.sin(toRad(x)),
      cos: x => Math.cos(toRad(x)),
      tan: x => Math.tan(toRad(x)),
      asin: x => fromRad(Math.asin(x)),
      acos: x => fromRad(Math.acos(x)),
      atan: x => fromRad(Math.atan(x)),
      sqrt: Math.sqrt,
      log: Math.log10,
      ln: Math.log,
      abs: Math.abs,
      fact: factorial
    };

    for (const name of Object.keys(funcs)) {
      s = s.replace(
        new RegExp('\\b' + name + '\\s*\\(', 'g'),
        'F_' + name + '('
      );
    }

    if (!/^[0-9+\-*/().,\sA-Za-z_]*$/.test(s)) {
      throw Error('Invalid input');
    }

    const fn = new Function(
      ...Object.keys(funcs).map(n => 'F_' + n),
      'return (' + s + ');'
    );

    const result = fn(...Object.values(funcs));

    if (typeof result !== 'number' || !Number.isFinite(result)) {
      throw Error('Math error');
    }

    return Number.parseFloat(result.toPrecision(12));
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function renderHistory() {
    $('historyList').innerHTML = history.length
      ? history.map(x => '<div class="history-item">' + escapeHtml(x) + '</div>').join('')
      : 'No calculations yet.';
  }

  function showRock() {
    const el = $('rockOverlay');
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
  }

  function calculate() {
    if (!expression.trim()) return;

    const raw = expression.replace(/\s/g, '');
    const normalized = raw.replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-');

    if (normalized === '1+1') {
      resultEl.textContent = 'FIGHT';
      history.unshift('1 + 1 = FIGHT');
      expression = '';
      expressionEl.textContent = '';
      renderHistory();
      return;
    }

    if (normalized === '1+2') {
      resultEl.textContent = 'FUCK YOU';
      history.unshift('1 + 2 = FUCK YOU');
      expression = '';
      expressionEl.textContent = '';
      renderHistory();
      return;
    }

    const meme = new Set([
      '70-1', '60+9', '23*3', '138/2', '80-11', '7*10-1'
    ]);

    try {
      if (meme.has(normalized)) {
        answer = 69;
        resultEl.textContent = '69';
        history.unshift(raw + ' = 69');
        expression = '';
        expressionEl.textContent = '';
        renderHistory();
        showRock();
        return;
      }

      const result = evaluate(expression);
      answer = result;
      resultEl.textContent = String(result);
      history.unshift(expression + ' = ' + result);
      history = history.slice(0, 12);
      expression = '';
      expressionEl.textContent = '';
      statusEl.textContent = 'CALCULATED';
      renderHistory();
    } catch (err) {
      resultEl.textContent = 'ERROR';
      statusEl.textContent = 'CHECK EXPRESSION';
    }
  }

  $('keys').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;

    const a = b.dataset.action;
    const v = b.dataset.insert;

    if (v !== undefined) {
      insert(v);
      return;
    }

    if (a === 'equals') calculate();

    if (a === 'clear') {
      expression = '';
      expressionEl.textContent = '';
      resultEl.textContent = '0';
      statusEl.textContent = 'CLEARED';
    }

    if (a === 'backspace') {
      expression = expression.slice(0, -1);
      expressionEl.textContent = expression;
    }

    if (a === 'sign') {
      expression = expression ? '-(' + expression + ')' : '-';
      expressionEl.textContent = expression;
    }
  });

  document.querySelector('.utility-row').addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.action;
    if (!a) return;

    if (a === 'angle') {
      degrees = !degrees;
      $('angleBtn').textContent = degrees ? 'DEG' : 'RAD';
      statusEl.textContent = degrees ? 'DEG MODE' : 'RAD MODE';
    }

    if (a === 'memory-clear') memory = 0;
    if (a === 'memory-recall') insert(String(memory));

    if (a === 'memory-add') {
      try {
        memory += expression ? evaluate(expression) : (Number(resultEl.textContent) || 0);
        statusEl.textContent = 'MEMORY STORED';
      } catch {}
    }

    if (a === 'history') {
      $('historyPanel').classList.toggle('hidden');
    }
  });

  $('historyPanel').addEventListener('click', e => {
    if (e.target.closest('[data-action="history-close"]')) {
      $('historyPanel').classList.add('hidden');
    }
  });

  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;

    document.querySelectorAll('.tab').forEach(x => {
      x.classList.toggle('active', x === b);
    });

    $('calcView').classList.toggle('hidden', b.dataset.view !== 'calc');
    $('gameView').classList.toggle('hidden', b.dataset.view !== 'game');
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      calculate();
    } else if (e.key === 'Backspace') {
      expression = expression.slice(0, -1);
      expressionEl.textContent = expression;
    } else if (e.key === 'Escape') {
      expression = '';
      expressionEl.textContent = '';
      resultEl.textContent = '0';
    } else if (/^[0-9.+\-*/()%]$/.test(e.key)) {
      insert(e.key);
    }
  });

  // ENDGAME GAME
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  const N = 12;
  const CELL = 30;

  const stoneColors = [
    '#25a9ff', '#ffe34d', '#ff4141',
    '#b65cff', '#36e078', '#ff9d36'
  ];

  let hero = {x: 2, y: 2};
  let thanos = {x: 9, y: 9};
  let stone = null;
  let heroStones = 0;
  let thanosStones = 0;
  let running = false;
  let tick = null;
  let dir = {x: 1, y: 0};
  let gameResultTimer = null;
  let shots = [];
  let slowTicks = 0;
  let fireCooldown = 0;

  function same(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function randomStone() {
    let p;
    do {
      p = {
        x: Math.floor(Math.random() * N),
        y: Math.floor(Math.random() * N)
      };
    } while (same(p, hero) || same(p, thanos));
    return p;
  }

  function rounded(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function drawIronMan(x, y) {
    const cx = x * CELL + 15;
    const cy = y * CELL + 15;

    ctx.save();
    ctx.shadowColor = '#ff4a2d';
    ctx.shadowBlur = 13;

    rounded(cx - 9, cy - 10, 18, 21, 5, '#c52d25');
    rounded(cx - 7, cy - 15, 14, 11, 4, '#e4a33c');

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#9ff5ff';
    ctx.fillRect(cx - 5, cy - 10, 3, 2);
    ctx.fillRect(cx + 2, cy - 10, 3, 2);

    ctx.fillStyle = '#f7d56a';
    ctx.fillRect(cx - 3, cy - 2, 6, 7);

    ctx.fillStyle = '#ffcf72';
    ctx.fillRect(cx - 12, cy - 7, 4, 12);
    ctx.fillRect(cx + 8, cy - 7, 4, 12);

    ctx.restore();
  }

  function drawThanos(x, y) {
    const cx = x * CELL + 15;
    const cy = y * CELL + 15;

    ctx.save();
    ctx.shadowColor = '#a86aff';
    ctx.shadowBlur = 13;

    rounded(cx - 10, cy - 8, 20, 19, 5, '#56308e');
    rounded(cx - 8, cy - 15, 16, 13, 5, '#9870c4');

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f6d66d';
    ctx.fillRect(cx - 6, cy - 8, 4, 2);
    ctx.fillRect(cx + 2, cy - 8, 4, 2);

    ctx.fillStyle = '#c9a2e8';
    ctx.fillRect(cx - 3, cy - 2, 6, 7);

    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, 360, 360);
    ctx.fillStyle = '#030a10';
    ctx.fillRect(0, 0, 360, 360);

    ctx.strokeStyle = '#102a39';
    ctx.lineWidth = .7;

    for (let i = 0; i <= N; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, 360);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(360, i * CELL);
      ctx.stroke();
    }

    if (stone) {
      ctx.fillStyle = stoneColors[(heroStones + thanosStones) % 6];
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 16;

      ctx.beginPath();
      ctx.moveTo(stone.x * CELL + 15, stone.y * CELL + 5);
      ctx.lineTo(stone.x * CELL + 25, stone.y * CELL + 15);
      ctx.lineTo(stone.x * CELL + 15, stone.y * CELL + 25);
      ctx.lineTo(stone.x * CELL + 5, stone.y * CELL + 15);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
    }

    shots.forEach(q => {
      ctx.save();
      ctx.fillStyle = '#ff7a22';
      ctx.shadowColor = '#ff4b16';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(q.x * CELL + 15, q.y * CELL + 15, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    drawIronMan(hero.x, hero.y);
    drawThanos(thanos.x, thanos.y);

    $('stoneCount').textContent =
      'IRON MAN ' + heroStones + ' · THANOS ' + thanosStones +
      ' / 6' + (slowTicks > 0 ? ' · SLOWED' : '');

    $('fireButton').disabled = !running || fireCooldown > 0;
    $('fireButton').textContent =
      fireCooldown > 0 ? 'RECHARGING…' : '🔥 FIRE REPULSOR';
  }

  function showGameOver(won) {
    running = false;
    clearInterval(tick);
    clearTimeout(gameResultTimer);

    const overlay = $('gameOver');
    const snap = $('snapScene');
    const rdj = $('rdjScene');
    const iron = $('ironWinScene');

    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');

    snap.classList.toggle('hidden', won);
    rdj.classList.add('hidden');
    iron.classList.toggle('hidden', !won);

    if (won) {
      $('gameMessage').textContent = 'IRON MAN GOT THE STONES FIRST!';
    } else {
      $('gameMessage').textContent = 'THANOS COLLECTED ALL SIX STONES.';

      gameResultTimer = setTimeout(() => {
        snap.classList.add('hidden');
        rdj.classList.remove('hidden');
      }, 1900);
    }
  }

  function moveThanos() {
    if (!stone) return;

    const dx = stone.x - thanos.x;
    const dy = stone.y - thanos.y;

    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
      thanos.x += Math.sign(dx);
    } else if (dy !== 0) {
      thanos.y += Math.sign(dy);
    } else if (dx !== 0) {
      thanos.x += Math.sign(dx);
    }
  }

  function step() {
    hero.x = Math.max(0, Math.min(N - 1, hero.x + dir.x));
    hero.y = Math.max(0, Math.min(N - 1, hero.y + dir.y));

    if (stone && same(hero, stone)) {
      heroStones++;
      if (heroStones >= 6) {
        draw();
        showGameOver(true);
        return;
      }
      stone = randomStone();
    }

    if (fireCooldown > 0) fireCooldown--;

    shots = shots.filter(q => {
      const dx = thanos.x - q.x;
      const dy = thanos.y - q.y;

      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
        slowTicks = 18;
        $('gameMessage').textContent = 'REPULSOR HIT! THANOS IS SLOWED!';
        return false;
      }

      if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
        q.x += Math.sign(dx);
      } else if (dy !== 0) {
        q.y += Math.sign(dy);
      }

      return q.x >= 0 && q.x < N && q.y >= 0 && q.y < N;
    });

    if (slowTicks > 0) {
      slowTicks--;
    } else {
      moveThanos();
    }

    if (stone && same(thanos, stone)) {
      thanosStones++;

      if (thanosStones >= 6) {
        draw();
        showGameOver(false);
        return;
      }

      stone = randomStone();
    }

    if (same(hero, thanos)) {
      draw();
      showGameOver(true);
      return;
    }

    draw();
  }

  function fire() {
    if (!running || fireCooldown > 0) return;

    shots.push({x: hero.x, y: hero.y});
    fireCooldown = 8;

    $('gameMessage').textContent = 'REPULSOR BLAST LAUNCHED!';
    draw();
  }

  function start() {
    clearInterval(tick);
    clearTimeout(gameResultTimer);

    $('gameOver').classList.remove('show');
    $('gameOver').setAttribute('aria-hidden', 'true');

    hero = {x: 2, y: 2};
    thanos = {x: 9, y: 9};
    dir = {x: 1, y: 0};

    heroStones = 0;
    thanosStones = 0;
    shots = [];
    slowTicks = 0;
    fireCooldown = 0;

    stone = randomStone();
    running = true;

    $('gameMessage').textContent =
      'CHASE THANOS. TAP FIRE TO SLOW HIM DOWN.';

    draw();
    tick = setInterval(step, 115);
  }

  function setDir(d) {
    const map = {
      up: {x: 0, y: -1},
      down: {x: 0, y: 1},
      left: {x: -1, y: 0},
      right: {x: 1, y: 0}
    };

    if (map[d]) dir = map[d];
  }

  $('startGame').addEventListener('click', start);
  $('fireButton').addEventListener('click', fire);

  document.querySelector('.dpad').addEventListener('click', e => {
    const b = e.target.closest('[data-dir]');
    if (b) setDir(b.dataset.dir);
  });

  document.addEventListener('keydown', e => {
    const m = {
      ArrowUp: 'up',
      w: 'up',
      ArrowDown: 'down',
      s: 'down',
      ArrowLeft: 'left',
      a: 'left',
      ArrowRight: 'right',
      d: 'right'
    };

    if (m[e.key] && running) {
      e.preventDefault();
      setDir(m[e.key]);
    }
  });

  function closeOverlay(id) {
    $(id).classList.remove('show');
    $(id).setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('[data-close="rock"]').forEach(b => {
    b.addEventListener('click', () => closeOverlay('rockOverlay'));
  });

  $('rockOverlay').addEventListener('click', e => {
    if (e.target.id === 'rockOverlay') closeOverlay('rockOverlay');
  });

  $('playAgain').addEventListener('click', start);
  $('closeGameOver').addEventListener('click', () => closeOverlay('gameOver'));

  draw();
})();