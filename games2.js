const MEM_ICONS = new Array('🍎','🍌','🍇','🍉','🍒','🍓','🍍','🥝','🥑','🌽','🥕','🍕','🍔','🍩','🍪','⚽');
let memCards, memFlipped, memMatched, memMoves, memLock, memLvl, memTotalScore;
function initMemory(resetAll) {
  if (resetAll) { memLvl = 1; memTotalScore = 0; }
  memCards = MEM_ICONS.concat(MEM_ICONS).sort(() => Math.random() - 0.5);
  memFlipped = new Array(); memMatched = new Array(); memMoves = 0; memLock = false; renderMemory();
}
function renderMemory() {
  document.getElementById('memLvl').innerText = memLvl;
  document.getElementById('memScore').innerText = memTotalScore;
  document.getElementById('memMoves').innerText = memMoves;
  const b = document.getElementById('memBoard'); b.innerHTML = '';
  memCards.forEach((icon, i) => {
    const isOpen = memFlipped.includes(i) || memMatched.includes(i);
    const d = document.createElement('div'); d.className = 'mem-card' + (isOpen ? ' flipped' : '');
    d.innerText = isOpen ? icon : '❓'; d.onclick = () => flipMem(i); b.appendChild(d);
  });
}
function flipMem(i) {
  if (memLock || memFlipped.includes(i) || memMatched.includes(i)) return;
  memFlipped.push(i); renderMemory();
  if (memFlipped.length === 2) {
    memMoves++; memLock = true;
    let a = memFlipped.at(0), b = memFlipped.at(1);
    if (memCards.at(a) === memCards.at(b)) {
      memMatched.push(a, b); memFlipped = new Array(); memLock = false; renderMemory();
      if (memMatched.length === 32) {
        memTotalScore += Math.max(100, 800 - memMoves * 10);
        fetch(API_URL + '/api/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: 'memory', userId: String(user.id), name: user.first_name, score: memTotalScore }) }).catch(()=>{});
        memLvl++; setTimeout(() => initMemory(false), 600);
      }
    } else setTimeout(() => { memFlipped = new Array(); memLock = false; renderMemory(); }, 650);
  }
}

let mineGrid, flagMode = false, mineStartTime;
function toggleFlagMode() { flagMode = !flagMode; document.getElementById('flagModeBtn').innerText = flagMode ? 'Режим: 🚩 Флаг' : 'Режим: ⛏️ Копать'; }
function initMines() {
  mineStartTime = Date.now();
  mineGrid = Array.from({length: 64}, () => ({ mine: false, open: false, flag: false, count: 0 }));
  let placed = 0;
  while (placed < 10) { let r = Math.floor(Math.random() * 64); if (!mineGrid.at(r).mine) { mineGrid.at(r).mine = true; placed++; } }
  for (let i = 0; i < 64; i++) {
    if (mineGrid.at(i).mine) continue;
    let r = Math.floor(i / 8), c = i % 8, cnt = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      let nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && mineGrid.at(nr*8+nc).mine) cnt++;
    }
    mineGrid.at(i).count = cnt;
  }
  renderMines();
}
function renderMines() {
  const b = document.getElementById('mineBoard'); b.innerHTML = '';
  mineGrid.forEach((cell, i) => {
    const d = document.createElement('div'); d.className = 'mine-cell' + (cell.open ? ' open' : '');
    if (cell.open) d.innerText = cell.mine ? '💣' : (cell.count || ''); else if (cell.flag) d.innerText = '🚩';
    d.onclick = () => clickMine(i); b.appendChild(d);
  });
}
function clickMine(i) {
  let cell = mineGrid.at(i);
  if (cell.open) return;
  if (flagMode) { cell.flag = !cell.flag; return renderMines(); }
  if (cell.flag) return;
  if (cell.mine) { mineGrid.forEach(c => { if (c.mine) c.open = true; }); renderMines(); return showEndMenu('mines', false, '💥 Бум!', 'Попробуйте еще раз', 0, initMines); }
  revealMine(i); renderMines();
  if (mineGrid.filter(c => !c.mine && !c.open).length === 0) {
    let sec = Math.floor((Date.now() - mineStartTime) / 1000);
    let pts = Math.max(100, 1000 - sec * 5);
    showEndMenu('mines', true, '🎉 Поле разминировано!', `Время: ${sec}с | Очки: ${pts}`, pts, initMines);
  }
}
function revealMine(i) {
  let cell = mineGrid.at(i);
  if (cell.open || cell.flag) return;
  cell.open = true;
  if (cell.count === 0) {
    let r = Math.floor(i / 8), c = i % 8;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      let nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) revealMine(nr * 8 + nc);
    }
  }
}
const hmWords = new Array('КОСМОС','ПИТОН','ТЕЛЕГРАМ','АЛГОРИТМ','ПЛАНЕТА','КЛАВИАТУРА','СЕРВЕР','МОНИТОР','ПРИЛОЖЕНИЕ','БРАУЗЕР');
let hmWord, hmGuessed = new Array(), hmHearts, hmStreak = 0;
function initHangman() { hmWord = hmWords.at(Math.floor(Math.random() * hmWords.length)); hmGuessed = new Array(); hmHearts = 6; renderHangman(); }
function renderHangman() {
  document.getElementById('hmStreak').innerText = hmStreak;
  document.getElementById('hmHearts').innerText = '❤️'.repeat(hmHearts) + '🖤'.repeat(6 - hmHearts);
  document.getElementById('hmWord').innerText = hmWord.split('').map(l => hmGuessed.includes(l) ? l : '_').join(' ');
  const kb = document.getElementById('hmKb'); kb.innerHTML = '';
  'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЬЭЮЯ'.split('').forEach(l => {
    const b = document.createElement('button'); b.className = 'kb-btn'; b.innerText = l;
    if (hmGuessed.includes(l)) { b.disabled = true; b.style.opacity = '0.3'; }
    b.onclick = () => guessHm(l); kb.appendChild(b);
  });
}
function guessHm(l) {
  hmGuessed.push(l); if (!hmWord.includes(l)) hmHearts--; renderHangman();
  if (hmHearts <= 0) { let old = hmStreak; hmStreak = 0; return showEndMenu('hangman', false, '💔 Сердечки кончились!', `Слово: ${hmWord} (Серия: ${old})`, 0, initHangman); }
  if (hmWord.split('').every(ch => hmGuessed.includes(ch))) { hmStreak++; return showEndMenu('hangman', true, '🎉 Слово угадано!', `Серия побед: ${hmStreak}`, hmStreak, initHangman); }
}

const sudSol = "534678912672195348198342567859761423426853791713924856961537284287419635345286179";
let sudCur, sudSel = -1, sudStartTime;
function initSudoku() {
  sudStartTime = Date.now(); sudSel = -1; sudCur = sudSol.split('').map(v => Math.random() < 0.45 ? v : '0');
  const nums = document.getElementById('sudNums'); nums.innerHTML = '';
  for (let n = 1; n <= 9; n++) { const b = document.createElement('button'); b.style.padding = '10px 11px'; b.innerText = n; b.onclick = () => setSudNum(String(n)); nums.appendChild(b); }
  renderSudoku();
}
function renderSudoku() {
  const b = document.getElementById('sudBoard'); b.innerHTML = '';
  sudCur.forEach((v, i) => {
    const d = document.createElement('div'); d.className = 'sud-cell' + (i === sudSel ? ' sel' : '');
    d.innerText = v === '0' ? '' : v; d.onclick = () => { sudSel = i; renderSudoku(); }; b.appendChild(d);
  });
}
function setSudNum(n) {
  if (sudSel === -1) return; sudCur.splice(sudSel, 1, n); renderSudoku();
  if (sudCur.join('') === sudSol) {
    let sec = Math.floor((Date.now() - sudStartTime) / 1000);
    let pts = Math.max(200, 1500 - sec * 3);
    showEndMenu('sudoku', true, '🎉 Судоку решено!', `Время: ${sec}с | Очки: ${pts}`, pts, initSudoku);
  }
}

let puzArr, puzMoves;
function initPuzzle() {
  puzArr = new Array(1,2,3,4,5,6,7,8,0); puzMoves = 0;
  for (let k = 0; k < 60; k++) {
    let z = puzArr.indexOf(0), r = Math.floor(z/3), c = z%3, moves = new Array();
    if (r>0) moves.push(z-3); if (r<2) moves.push(z+3); if (c>0) moves.push(z-1); if (c<2) moves.push(z+1);
    let m = moves.at(Math.floor(Math.random()*moves.length));
    let tmp = puzArr.at(z); puzArr.splice(z, 1, puzArr.at(m)); puzArr.splice(m, 1, tmp);
  }
  renderPuzzle();
}
function renderPuzzle() {
  document.getElementById('puzMoves').innerText = puzMoves;
  const b = document.getElementById('puzBoard'); b.innerHTML = '';
  puzArr.forEach((v, i) => {
    const d = document.createElement('div'); d.className = 'puz-tile'; d.style.opacity = v === 0 ? '0' : '1';
    d.innerText = v || ''; d.onclick = () => movePuzzle(i); b.appendChild(d);
  });
}
function movePuzzle(i) {
  let z = puzArr.indexOf(0);
  if (Math.abs(Math.floor(i/3) - Math.floor(z/3)) + Math.abs(i%3 - z%3) === 1) {
    let tmp = puzArr.at(z); puzArr.splice(z, 1, puzArr.at(i)); puzArr.splice(i, 1, tmp);
    puzMoves++; renderPuzzle();
    if (puzArr.join('') === '123456780') {
      let pts = Math.max(100, 1000 - puzMoves * 10);
      showEndMenu('puzzle', true, '🎉 Пазл собран!', `Ходов: ${puzMoves} | Очки: ${pts}`, pts, initPuzzle);
    }
  }
}
