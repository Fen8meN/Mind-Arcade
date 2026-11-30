const API_URL = "https://" + "mindarcade.egorimistream556.workers.dev";
const tg = window.Telegram?.WebApp;
if (tg) tg.expand();
const user = tg?.initDataUnsafe?.user || { id: 'anon_' + Math.floor(Math.random()*1000), first_name: 'Игрок' };

let gameLoop, timerLoop, currentGame = '';

const GAME_INFO = {
  snake: { icon: '🐍', title: 'Классическая Змейка', desc: 'Собирай яблоки и расти. Врезался в стену или хвост — проигрыш. Выбери скорость ниже:', lb: false },
  ttt: { icon: '❌', title: 'Крестики-нолики', desc: 'Матч до 2 побед против ИИ! В 1-м раунде ходишь ты, дальше первым ходит проигравший.', lb: true },
  battleship: { icon: '🚢', title: 'Морской бой', desc: 'Расставь корабли (1×5, 2×3, 2×2) и потопи флот ИИ. На каждый выстрел дается 15 секунд.', lb: true },
  memory: { icon: '🃏', title: 'Запомни пару (4×8)', desc: 'Бесконечные уровни на большом поле из 32 карточек. Открывай пары и копи очки!', lb: true },
  mines: { icon: '💣', title: 'Сапёр', desc: 'Открой все безопасные клетки на поле 8×8, не подорвавшись на 10 минах.', lb: true },
  hangman: { icon: '❤️', title: 'Виселица', desc: 'Угадывай слова по буквам, пока не сгорели все 6 сердечек.', lb: true },
  sudoku: { icon: '🧩', title: 'Судоку', desc: 'Заполни сетку 9×9 цифрами от 1 до 9 без повторений.', lb: true },
  puzzle: { icon: '🖼️', title: 'Тайл-пазл', desc: 'Собери костяшки по порядку от 1 до 8 за минимум ходов.', lb: true }
};

function openIntro(id) {
  clearInterval(gameLoop); clearInterval(timerLoop);
  currentGame = id;
  const info = GAME_INFO[id];
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('introScreen').classList.add('active');
  document.getElementById('introIcon').innerText = info.icon;
  document.getElementById('introTitle').innerText = info.title;
  document.getElementById('introDesc').innerText = info.desc;
  document.getElementById('snakeSpeedBox').style.display = (id === 'snake') ? 'flex' : 'none';
  const lbBtn = document.getElementById('introLbBtn');
  lbBtn.style.display = info.lb ? 'block' : 'none';
  lbBtn.onclick = () => showLeaderboard(id, info.title);
  document.getElementById('introStartBtn').onclick = () => startGame(id);
}

function startGame(id) {
  clearInterval(gameLoop); clearInterval(timerLoop);
  currentGame = id;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if (id === 'snake') startSnake();
  if (id === 'ttt') initTTTMatch();
  if (id === 'battleship') initBattleship();
  if (id === 'memory') initMemory(true);
  if (id === 'mines') initMines();
  if (id === 'hangman') initHangman();
  if (id === 'sudoku') initSudoku();
  if (id === 'puzzle') initPuzzle();
}

function goMenu() {
  clearInterval(gameLoop); clearInterval(timerLoop);
  currentGame = '';
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('menu').classList.add('active');
}

function closeModal(id) { document.getElementById(id).classList.remove('show'); }

function showEndMenu(gameId, isWin, title, text, score, restartFn) {
  clearInterval(gameLoop); clearInterval(timerLoop);
  document.getElementById('endIcon').innerText = isWin ? '🏆' : '💀';
  document.getElementById('endTitle').innerText = title;
  document.getElementById('endText').innerText = text;
  document.getElementById('restartBtn').onclick = () => { closeModal('endModal'); restartFn(); };
  document.getElementById('endModal').classList.add('show');
  if (gameId !== 'snake' && score > 0) {
    fetch(API_URL + '/api/score', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: gameId, userId: String(user.id), name: user.first_name, score })
    }).catch(()=>{});
  }
}

async function showLeaderboard(gameId, title) {
  document.getElementById('lbTitle').innerText = '🏆 Топ: ' + title;
  document.getElementById('lbList').innerHTML = 'Загрузка...';
  document.getElementById('lbModal').classList.add('show');
  try {
    const res = await fetch(API_URL + '/api/leaderboard?game=' + gameId);
    const data = await res.json();
    document.getElementById('lbList').innerHTML = data.length
      ? data.map((r, i) => `<div class="lb-row"><span>${i+1}. ${r.name}</span><b>${r.score}</b></div>`).join('')
      : '<div style="text-align:center;color:#a1a1aa;">Пока нет рекордов</div>';
  } catch (e) {
    document.getElementById('lbList').innerHTML = '<div style="color:#ef4444;">Ошибка связи</div>';
  }
}

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (currentGame === 'snake') {
    if (k === 'arrowup' || k === 'w' || k === 'ц') { e.preventDefault(); setSnakeDir('UP'); }
    if (k === 'arrowdown' || k === 's' || k === 'ы') { e.preventDefault(); setSnakeDir('DOWN'); }
    if (k === 'arrowleft' || k === 'a' || k === 'ф') { e.preventDefault(); setSnakeDir('LEFT'); }
    if (k === 'arrowright' || k === 'd' || k === 'в') { e.preventDefault(); setSnakeDir('RIGHT'); }
  }
  if (currentGame === 'sudoku' && e.key >= '1' && e.key <= '9') setSudNum(e.key);
  if (currentGame === 'hangman' && /^[а-яё]$/i.test(e.key)) {
    const ch = e.key.toUpperCase().replace('Ё', 'Е');
    if (!hmGuessed.includes(ch)) guessHm(ch);
  }
});
let dir = 'RIGHT', nextDir = 'RIGHT', snakeSpeed = 120;
function setSnakeSpeed(ms, btnId) {
  snakeSpeed = ms;
  new Array('spdSlow', 'spdNorm', 'spdFast').forEach(id => document.getElementById(id).style.borderColor = (id === btnId) ? '#22c55e' : '#3f3f46');
}
function setSnakeDir(d) {
  if (d === 'UP' && dir !== 'DOWN') nextDir = 'UP';
  if (d === 'DOWN' && dir !== 'UP') nextDir = 'DOWN';
  if (d === 'LEFT' && dir !== 'RIGHT') nextDir = 'LEFT';
  if (d === 'RIGHT' && dir !== 'LEFT') nextDir = 'RIGHT';
}
function startSnake() {
  const ctx = document.getElementById('snakeCanvas').getContext('2d');
  let snake = new Array({x: 150, y: 150}, {x: 135, y: 150}, {x: 120, y: 150});
  let food = {x: 60, y: 60}, score = 0;
  dir = 'RIGHT'; nextDir = 'RIGHT';
  document.getElementById('snakeScore').innerText = 0;
  gameLoop = setInterval(() => {
    dir = nextDir;
    let head = {x: snake.at(0).x, y: snake.at(0).y};
    if (dir === 'LEFT') head.x -= 15; if (dir === 'RIGHT') head.x += 15;
    if (dir === 'UP') head.y -= 15; if (dir === 'DOWN') head.y += 15;
    if (head.x < 0 || head.x >= 300 || head.y < 0 || head.y >= 300 || snake.some(s => s.x === head.x && s.y === head.y)) {
      return showEndMenu('snake', false, '💥 Врезался!', 'Собрано яблок: ' + score, 0, startSnake);
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score++; document.getElementById('snakeScore').innerText = score;
      food = {x: Math.floor(Math.random()*20)*15, y: Math.floor(Math.random()*20)*15};
    } else snake.pop();
    ctx.fillStyle = '#09090b'; ctx.fillRect(0,0,300,300);
    ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 1;
    for (let x = 0; x <= 300; x += 15) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 300); ctx.stroke(); }
    for (let y = 0; y <= 300; y += 15) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(300, y); ctx.stroke(); }
    ctx.fillStyle = '#ef4444'; ctx.fillRect(food.x + 1, food.y + 1, 13, 13);
    snake.forEach((s, idx) => { ctx.fillStyle = idx === 0 ? '#4ade80' : '#22c55e'; ctx.fillRect(s.x + 1, s.y + 1, 13, 13); });
  }, snakeSpeed);
}

let tttState, tttActive, tttRound, tttUserW, tttBotW, tttFirst;
const TTT_WINS = new Array(new Array(0,1,2), new Array(3,4,5), new Array(6,7,8), new Array(0,3,6), new Array(1,4,7), new Array(2,5,8), new Array(0,4,8), new Array(2,4,6));
function initTTTMatch() { tttRound = 1; tttUserW = 0; tttBotW = 0; tttFirst = 'USER'; startTTTRound(); }
function startTTTRound() {
  tttState = Array(9).fill(''); tttActive = true;
  document.getElementById('tttRound').innerText = tttRound;
  document.getElementById('tttUserW').innerText = tttUserW;
  document.getElementById('tttBotW').innerText = tttBotW;
  renderTTT();
  if (tttFirst === 'BOT') {
    document.getElementById('tttTurnInfo').innerText = 'Первым ходит ИИ (O)...';
    tttActive = false; setTimeout(botMoveTTT, 450);
  } else document.getElementById('tttTurnInfo').innerText = 'Ваш ход (X)';
}
function renderTTT() {
  const b = document.getElementById('ttt-board'); b.innerHTML = '';
  tttState.forEach((v, i) => {
    const d = document.createElement('div'); d.className = 'ttt-cell'; d.innerText = v;
    d.style.color = v === 'X' ? '#60a5fa' : '#f87171';
    d.onclick = () => playTTT(i); b.appendChild(d);
  });
}
function playTTT(i) {
  if (!tttActive || tttState.at(i)) return;
  tttState.splice(i, 1, 'X'); renderTTT();
  if (checkTTTWin('X')) return finishTTTRound('USER');
  if (!tttState.includes('')) return finishTTTRound('DRAW');
  tttActive = false; document.getElementById('tttTurnInfo').innerText = 'Думает ИИ...';
  setTimeout(botMoveTTT, 400);
}
function botMoveTTT() {
  if (currentGame !== 'ttt') return;
  let empty = tttState.map((v, idx) => v === '' ? idx : null).filter(v => v !== null);
  if (!empty.length) return;
  let move = -1;
  if (Math.random() < 0.75) {
    for (let p of new Array('O', 'X')) {
      if (move !== -1) break;
      for (let c of TTT_WINS) {
        let vals = c.map(idx => tttState.at(idx));
        if (vals.filter(v => v === p).length === 2 && vals.includes('')) { move = c.at(vals.indexOf('')); break; }
      }
    }
    if (move === -1 && tttState.at(4) === '' && Math.random() < 0.6) move = 4;
  }
  if (move === -1) move = empty.at(Math.floor(Math.random() * empty.length));
  tttState.splice(move, 1, 'O'); renderTTT();
  if (checkTTTWin('O')) return finishTTTRound('BOT');
  if (!tttState.includes('')) return finishTTTRound('DRAW');
  tttActive = true; document.getElementById('tttTurnInfo').innerText = 'Ваш ход (X)';
}
function checkTTTWin(p) { return TTT_WINS.some(c => c.every(i => tttState.at(i) === p)); }
function finishTTTRound(winner) {
  tttActive = false;
  if (winner === 'USER') { tttUserW++; tttFirst = 'BOT'; document.getElementById('tttTurnInfo').innerText = 'Раунд за вами!'; }
  else if (winner === 'BOT') { tttBotW++; tttFirst = 'USER'; document.getElementById('tttTurnInfo').innerText = 'Раунд за ИИ!'; }
  else document.getElementById('tttTurnInfo').innerText = 'Ничья в раунде!';
  document.getElementById('tttUserW').innerText = tttUserW;
  document.getElementById('tttBotW').innerText = tttBotW;
  if (tttUserW >= 2) {
    let pts = tttBotW === 0 ? 300 : 200;
    return setTimeout(() => showEndMenu('ttt', true, '🎉 Победа в матче!', `Счет ${tttUserW}:${tttBotW} | Очки: ${pts}`, pts, initTTTMatch), 700);
  }
  if (tttBotW >= 2) return setTimeout(() => showEndMenu('ttt', false, '💀 Поражение в матче', `ИИ выиграл ${tttBotW}:${tttUserW}`, 0, initTTTMatch), 700);
  tttRound++; setTimeout(startTTTRound, 1100);
}
const BS_FLEET = new Array(5, 3, 3, 2, 2);
let bsPhase, bsMyBoard, bsBotBoard, bsMyShots, bsBotShots, bsShipIdx, bsHoriz, bsTurn, bsSec, bsBotTargets;
function initBattleship() {
  clearInterval(timerLoop);
  bsPhase = 'SETUP'; bsMyBoard = Array(100).fill(0); bsBotBoard = Array(100).fill(0);
  bsMyShots = Array(100).fill(0); bsBotShots = Array(100).fill(0);
  bsShipIdx = 0; bsHoriz = true; bsBotTargets = new Array();
  document.getElementById('bsSetupControls').style.display = 'flex';
  document.getElementById('bsPlayControls').style.display = 'none';
  document.getElementById('bsStartBattleBtn').style.display = 'none';
  updateBsStatus(); renderBsBoard();
}
function bsRotate() { bsHoriz = !bsHoriz; document.getElementById('bsDirLabel').innerText = bsHoriz ? 'Гориз.' : 'Верт.'; }
function updateBsStatus() {
  if (bsShipIdx < BS_FLEET.length) document.getElementById('bsStatus').innerText = `Поставьте корабль на ${BS_FLEET.at(bsShipIdx)} палуб`;
  else { document.getElementById('bsStatus').innerText = 'Флот готов! Жмите «В бой!»'; document.getElementById('bsStartBattleBtn').style.display = 'block'; }
}
function canPlaceShip(board, pos, len, horiz) {
  let r = Math.floor(pos / 10), c = pos % 10;
  if ((horiz && c + len > 10) || (!horiz && r + len > 10)) return false;
  for (let k = 0; k < len; k++) {
    let nr = r + (horiz ? 0 : k), nc = c + (horiz ? k : 0);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      let cr = nr + dr, cc = nc + dc;
      if (cr >= 0 && cr < 10 && cc >= 0 && cc < 10 && board.at(cr * 10 + cc) === 1) return false;
    }
  }
  return true;
}
function placeShipOnBoard(board, pos, len, horiz) {
  let r = Math.floor(pos / 10), c = pos % 10;
  for (let k = 0; k < len; k++) board.splice((r + (horiz ? 0 : k)) * 10 + (c + (horiz ? k : 0)), 1, 1);
}
function generateRandomFleet() {
  let b = Array(100).fill(0);
  for (let len of BS_FLEET) {
    let placed = false, tries = 0;
    while (!placed && tries < 200) {
      tries++; let pos = Math.floor(Math.random() * 100), h = Math.random() < 0.5;
      if (canPlaceShip(b, pos, len, h)) { placeShipOnBoard(b, pos, len, h); placed = true; }
    }
  }
  return b;
}
function bsAutoPlace() { bsMyBoard = generateRandomFleet(); bsShipIdx = BS_FLEET.length; updateBsStatus(); renderBsBoard(); }
function startBsBattle() {
  bsBotBoard = generateRandomFleet(); bsPhase = 'PLAY'; bsTurn = 'USER';
  document.getElementById('bsSetupControls').style.display = 'none';
  document.getElementById('bsStartBattleBtn').style.display = 'none';
  document.getElementById('bsPlayControls').style.display = 'flex';
  startBsTurnTimer(); renderBsBoard();
}
function startBsTurnTimer() {
  clearInterval(timerLoop); bsSec = 15;
  document.getElementById('bsTimer').innerText = bsSec;
  document.getElementById('bsStatus').innerText = '🎯 Ваш выстрел (поле врага)';
  renderBsBoard();
  timerLoop = setInterval(() => {
    bsSec--; document.getElementById('bsTimer').innerText = bsSec;
    if (bsSec <= 0) {
      clearInterval(timerLoop); bsTurn = 'BOT';
      document.getElementById('bsStatus').innerText = '⏰ Время вышло! Стреляет ИИ...';
      renderBsBoard(); setTimeout(botShootBs, 800);
    }
  }, 1000);
}
function renderBsBoard() {
  const b = document.getElementById('bsBoard'); b.innerHTML = '';
  const showEnemy = (bsPhase === 'PLAY' && bsTurn === 'USER');
  for (let i = 0; i < 100; i++) {
    const d = document.createElement('div'); d.className = 'bs-cell';
    if (bsPhase === 'SETUP' || !showEnemy) {
      if (bsMyBoard.at(i) === 1) { d.style.background = '#22c55e'; d.innerText = '🚢'; }
      if (bsBotShots.at(i) === 1) { d.style.background = '#334155'; d.innerText = '•'; }
      if (bsBotShots.at(i) === 2) { d.style.background = '#ef4444'; d.innerText = '🔥'; }
    } else {
      if (bsMyShots.at(i) === 1) { d.style.background = '#334155'; d.innerText = '•'; }
      if (bsMyShots.at(i) === 2) { d.style.background = '#ef4444'; d.innerText = '🔥'; }
    }
    d.onclick = () => clickBsCell(i); b.appendChild(d);
  }
  if (bsPhase === 'PLAY') {
    document.getElementById('bsMyLeft').innerText = 15 - bsBotShots.filter(v => v === 2).length;
    document.getElementById('bsBotLeft').innerText = 15 - bsMyShots.filter(v => v === 2).length;
  }
}
function clickBsCell(i) {
  if (bsPhase === 'SETUP') {
    if (bsShipIdx >= BS_FLEET.length) return;
    let len = BS_FLEET.at(bsShipIdx);
    if (canPlaceShip(bsMyBoard, i, len, bsHoriz)) { placeShipOnBoard(bsMyBoard, i, len, bsHoriz); bsShipIdx++; updateBsStatus(); renderBsBoard(); }
    return;
  }
  if (bsPhase !== 'PLAY' || bsTurn !== 'USER' || bsMyShots.at(i) !== 0) return;
  if (bsBotBoard.at(i) === 1) {
    bsMyShots.splice(i, 1, 2); renderBsBoard();
    if (bsMyShots.filter(v => v === 2).length >= 15) {
      let myLeft = 15 - bsBotShots.filter(v => v === 2).length;
      return showEndMenu('battleship', true, '🎉 Победа на море!', `Осталось палуб: ${myLeft} | Очки: ${200 + myLeft * 20}`, 200 + myLeft * 20, initBattleship);
    }
    startBsTurnTimer();
  } else {
    bsMyShots.splice(i, 1, 1); clearInterval(timerLoop); bsTurn = 'BOT';
    document.getElementById('bsStatus').innerText = '💦 Мимо! Ход ИИ (ваше поле)...';
    renderBsBoard(); setTimeout(botShootBs, 850);
  }
}
function botShootBs() {
  if (currentGame !== 'battleship' || bsPhase !== 'PLAY') return;
  let target = -1;
  while (bsBotTargets.length > 0) { let cand = bsBotTargets.shift(); if (bsBotShots.at(cand) === 0) { target = cand; break; } }
  if (target === -1) {
    let avail = bsBotShots.map((v, idx) => v === 0 ? idx : null).filter(v => v !== null);
    if (!avail.length) return;
    target = avail.at(Math.floor(Math.random() * avail.length));
  }
  if (bsMyBoard.at(target) === 1) {
    bsBotShots.splice(target, 1, 2);
    let r = Math.floor(target / 10), c = target % 10;
    if (r > 0) bsBotTargets.push(target - 10); if (r < 9) bsBotTargets.push(target + 10);
    if (c > 0) bsBotTargets.push(target - 1); if (c < 9) bsBotTargets.push(target + 1);
    renderBsBoard();
    if (bsBotShots.filter(v => v === 2).length >= 15) return showEndMenu('battleship', false, '💀 Ваш флот потоплен!', 'ИИ уничтожил все ваши корабли', 0, initBattleship);
    setTimeout(botShootBs, 750);
  } else {
    bsBotShots.splice(target, 1, 1); renderBsBoard();
    setTimeout(() => { if (currentGame === 'battleship') { bsTurn = 'USER'; startBsTurnTimer(); } }, 750);
  }
}
