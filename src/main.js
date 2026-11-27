
import './style.css';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="game-shell">
    <header class="topbar">
      <div class="brand"><span class="brand-bug">🦟</span><span>모기 퇴치 대작전</span></div>
      <button class="sound-toggle" id="soundBtn" aria-label="효과음 켜기/끄기">🔊</button>
    </header>

    <section class="intro">
      <div class="eyebrow">SUM TO TEN · MOSQUITO HUNT</div>
      <h1>모기를 잡아라! <span>🎯</span></h1>
      <p>모기를 차례대로 톡톡! 숫자의 합이 <b>10</b>이 되면 퇴치 성공!</p>
    </section>

    <section class="stats" aria-label="게임 정보">
      <div class="stat"><span>점수</span><strong id="score">0</strong></div>
      <div class="stat timer-stat"><span>남은 시간</span><strong id="timer">60<span class="unit">초</span></strong></div>
      <div class="stat"><span>최고 점수</span><strong id="best">0</strong></div>
    </section>

    <div class="bottom-actions">
      <button class="main-btn" id="startBtn">게임 시작하기 <span>→</span></button>
      <p class="microcopy">60초 동안 최대한 많은 모기를 잡아보세요!</p>
    </div>

    <section class="arena-wrap">
      <div class="arena-head">
        <span class="arena-label"><i></i> 모기 출몰 구역</span>

        <div class="arena-controls">
          <span class="level-label" id="level">LEVEL 1</span>

          <button class="pause-btn" id="pauseBtn"
            aria-label="일시정지" title="일시정지" disabled>
            ⏸
          </button>

          <button class="expand-btn" id="expandBtn"
            aria-label="게임창 확대" title="게임창 확대">
            ⛶
          </button>
        </div>
      </div>

      <div class="arena" id="arena">
        <div class="game-start-overlay" id="gameStartOverlay">
          <button type="button" class="game-start-center" id="gameStartCenter">
            🦟 게임 시작하기!
          </button>
        </div>

        <div class="room-decor decor-plant">🪴</div>
        <div class="room-decor decor-window">☀️</div>
        <div class="room-decor decor-lamp">💡</div>

        <div class="hint-bubble" id="hint">숫자 모기를 골라보세요!</div>
        <div class="mosquito-layer" id="mosquitoLayer"></div>
        <div class="float-layer" id="floatLayer"></div>
      </div>

      <div class="arena-foot">
        <span>👆 모기를 순서대로 터치하세요</span>
        <span id="mosquitoCount">모기 0마리</span>
      </div>
    </section>

    <section class="selection-panel">
      <div class="selection-top">
        <div><span class="selection-title">현재 선택</span><span class="selection-sub">합계가 10이면 퇴치!</span></div>
        <strong id="sum">0 <small>/ 10</small></strong>
      </div>
      <div class="selected-numbers" id="selectedNumbers"><span class="empty-selection">모기를 선택하면 숫자가 보여요</span></div>
      <div class="progress-track"><div class="progress-fill" id="progress"></div></div>
      <div class="selection-actions">
        <button class="ghost-btn" id="undoBtn">↶ 하나 취소</button>
        <button class="ghost-btn" id="clearBtn">다시 선택</button>
      </div>
    </section>
  </main>

  <div class="modal hidden" id="modal">
    <div class="modal-card">
      <div class="modal-emoji" id="modalEmoji">🦟</div>
      <div class="modal-kicker" id="modalKicker">READY?</div>
      <h2 id="modalTitle">모기 퇴치 대작전</h2>
      <p id="modalText">숫자를 더해 10을 만들면 모기들이 사라져요!</p>
      <div class="modal-score hidden" id="finalScore"></div>
      <button class="main-btn" id="modalBtn">시작하기 <span>→</span></button>
    </div>
  </div>
`;

const $ = (id) => document.getElementById(id);
const arena = $('arena');
const layer = $('mosquitoLayer');
const floatLayer = $('floatLayer');
const modal = $('modal');

let mosquitoes = [];
let selected = [];
let score = 0;
let timeLeft = 60;
let running = false;
let timerId = null;
let spawnId = null;
let rafId = null;
let lastTime = 0;
let soundOn = true;
let audioCtx = null;
let best = Number(localStorage.getItem('mosquitoBest') || 0);

$('best').textContent = best;

const random = (min, max) => Math.random() * (max - min) + min;
const total = () => selected.reduce((sum, m) => sum + m.value, 0);

// ===================================
// 효과음 시스템
// ===================================

function playSound(notes, type = 'square', volume = 0.07) {
  if (!soundOn) return;

  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    notes.forEach(([freq, duration, delay = 0]) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);

      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(volume, now + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + delay + duration
      );

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + delay);
      osc.stop(now + delay + duration);
    });
  } catch {}
}

// 모기 선택
function soundSelect() {
  playSound([
    [620, 0.07, 0],
    [850, 0.09, 0.045]
  ], 'sine', 0.06);
}

// 선택 취소
function soundDeselect() {
  playSound([
    [420, 0.08, 0],
    [300, 0.09, 0.05]
  ], 'sine', 0.05);
}

// 10 초과
function soundFail() {
  playSound([
    [300, 0.12, 0],
    [220, 0.2, 0.12]
  ], 'sawtooth', 0.045);
}

// 합계 10 퇴치 성공
function soundSuccess() {
  playSound([
    [523, 0.12, 0],
    [659, 0.12, 0.09],
    [784, 0.15, 0.18],
    [1047, 0.25, 0.28]
  ], 'square', 0.055);
}

// 게임 종료
function soundGameOver() {
  playSound([
    [523, 0.18, 0],
    [440, 0.18, 0.2],
    [349, 0.25, 0.4],
    [262, 0.4, 0.65]
  ], 'triangle', 0.06);
}

// ===================================
// 배경음악 시스템
// ===================================

let bgmTimer = null;
let bgmStep = 0;

const bgmNotes = [
  523, 659, 784, 659,
  523, 659, 880, 784,
  659, 784, 988, 784,
  659, 587, 523, 587
];

function playBgmNote(freq) {
  if (!soundOn) return;

  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.17);
  } catch {}
}

function startBgm() {
  if (bgmTimer || !soundOn || !running || paused) return;

  function nextNote() {
    if (!soundOn || !running || paused) {
      stopBgm();
      return;
    }

    playBgmNote(bgmNotes[bgmStep]);
    bgmStep = (bgmStep + 1) % bgmNotes.length;

    bgmTimer = setTimeout(nextNote, 190);
  }

  nextNote();
}

function stopBgm() {
  clearTimeout(bgmTimer);
  bgmTimer = null;
}

// ===================================
// 선택 화면 업데이트
// ===================================

function updateSelection() {
  const sum = total();

  $('sum').innerHTML = `${sum} <small>/ 10</small>`;
  $('progress').style.width = `${Math.min(sum / 10 * 100, 100)}%`;
  $('progress').classList.toggle('complete', sum === 10);

  $('selectedNumbers').innerHTML = selected.length
    ? selected.map(m => `<span class="number-chip">${m.value}</span>`).join('<span class="plus">+</span>')
    : '<span class="empty-selection">모기를 선택하면 숫자가 보여요</span>';

  $('undoBtn').disabled = !selected.length;
  $('clearBtn').disabled = !selected.length;
}

// ===================================
// 모기 생성
// ===================================

function makeMosquito(value) {
  if (value === undefined) {
    const r = Math.random();

    if (r < 0.13) {
      value = 1; // 1은 13%
    } else if (r < 0.20) {
      value = 9; // 9는 7%
    } else if (r < 0.27) {
      value = 8; // 8은 7%
    } else {
      value = Math.floor(Math.random() * 6) + 2; // 2~7은 나머지 73%
    }
  }

  const el = document.createElement('button');

  el.className = 'mosquito';
  el.type = 'button';
  el.setAttribute('aria-label', `숫자 ${value} 모기 선택`);

  el.innerHTML = `
    <span class="wing wing-left"></span><span class="wing wing-right"></span>
    <span class="bug-body"><span class="bug-face">•ᴗ•</span><b>${value}</b></span>
    <span class="bug-legs">⌁⌁</span>`;

  const bounds = arena.getBoundingClientRect();

  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Math.random()),
    value,
    el,
    x: random(8, Math.max(9, bounds.width - 70)),
    y: random(65, Math.max(75, bounds.height - 90)),
    vx: random(-28, 28),
    vy: random(-22, 22),
    phase: random(0, Math.PI * 2),
    speed: random(0.65, 1.35),
  };

  el.style.left = '0px';
  el.style.top = '0px';
  el.style.transform = `translate(${item.x}px, ${item.y}px)`;

  el.addEventListener('click', () => selectMosquito(item));

  layer.appendChild(el);
  mosquitoes.push(item);

  $('mosquitoCount').textContent = `모기 ${mosquitoes.length}마리`;
}

// ===================================
// 모기 선택
// ===================================

function selectMosquito(m) {
  if (!running || paused) return;

  // 이미 선택된 모기를 다시 클릭하면 선택 해제
  if (m.el.classList.contains('selected')) {
    selected = selected.filter(item => item !== m);
    m.el.classList.remove('selected');

    updateSelection();
    soundDeselect();

    return;
  }

  const next = total() + m.value;

  if (next > 10) {
    selected.forEach(item => item.el.classList.remove('selected'));
    selected = [];

    updateSelection();
    soundFail();

    showFloat(m.x + 24, m.y, '앗! 10을 넘었어요', 'oops');

    return;
  }

  selected.push(m);
  m.el.classList.add('selected');

  soundSelect();
  updateSelection();

  if (next === 10) {
    const victims = [...selected];

    score += victims.length * 10 + 10;
    $('score').textContent = score;

    victims.forEach((item, index) => {
      item.el.classList.add('popped');

      showFloat(
        item.x + 22,
        item.y,
        index === 0 ? '팡! ✨' : '잡았다!',
        'success'
      );

      setTimeout(() => removeMosquito(item), 260);
    });

    selected = [];
    updateSelection();

    soundSuccess();

    $('hint').textContent = '완벽해요! 모기 퇴치 성공 🎉';
    $('hint').classList.add('show');

    setTimeout(() => $('hint').classList.remove('show'), 900);

    if (mosquitoes.length < 13) {
      setTimeout(() => {
        if (running && !paused) {
          makeMosquito();
          makeMosquito();
        }
      }, 320);
    }
  }
}

// ===================================
// 모기 제거
// ===================================

function removeMosquito(m) {
  m.el.remove();

  mosquitoes = mosquitoes.filter(item => item !== m);
  selected = selected.filter(item => item !== m);

  $('mosquitoCount').textContent = `모기 ${mosquitoes.length}마리`;
}

// ===================================
// 점수 효과 표시
// ===================================

function showFloat(x, y, text, kind) {
  const el = document.createElement('div');

  el.className = `float-text ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;

  floatLayer.appendChild(el);

  setTimeout(() => el.remove(), 850);
}

// ===================================
// 모기 움직임
// ===================================

function animate(timestamp) {
  if (!running || paused) return;

  const dt = Math.min((timestamp - (lastTime || timestamp)) / 1000, 0.04);

  lastTime = timestamp;

  const w = arena.clientWidth;
  const h = arena.clientHeight;

  mosquitoes.forEach(m => {
    m.phase += dt * m.speed * 2.5;

    m.x += (m.vx + Math.sin(m.phase) * 18) * dt;
    m.y += (m.vy + Math.cos(m.phase * 0.8) * 14) * dt;

    if (m.x < 4 || m.x > w - 62) m.vx *= -1;
    if (m.y < 58 || m.y > h - 75) m.vy *= -1;

    m.x = Math.max(4, Math.min(w - 62, m.x));
    m.y = Math.max(58, Math.min(h - 75, m.y));

    m.el.style.transform =
      `translate(${m.x}px, ${m.y}px) rotate(${Math.sin(m.phase) * 9}deg)`;
  });

  rafId = requestAnimationFrame(animate);
}

// ===================================
// 게임 시작
// ===================================

function startGame() {
  clearInterval(timerId);
  clearInterval(spawnId);
  cancelAnimationFrame(rafId);
  stopBgm();

  score = 0;
  timeLeft = 60;
  selected = [];
  mosquitoes = [];

  $('score').textContent = '0';
  $('timer').innerHTML = '60<span class="unit">초</span>';
  $('timer').classList.remove('urgent');
  $('level').textContent = 'LEVEL 1';

  layer.innerHTML = '';
  floatLayer.innerHTML = '';

  updateSelection();

  for (let i = 0; i < 8; i++) {
    makeMosquito();
  }

  paused = false;

  pauseBtn.disabled = false;
  pauseBtn.textContent = '⏸';
  pauseBtn.setAttribute('aria-label', '일시정지');
  pauseBtn.title = '일시정지';

  running = true;
  lastTime = 0;

  modal.classList.add('hidden');
  gameStartOverlay.classList.add('hidden');

  $('startBtn').textContent = '게임 다시 시작 ↻';

  // 배경음악 시작
  startBgm();

  timerId = setInterval(() => {
    timeLeft--;

    $('timer').innerHTML = `${timeLeft}<span class="unit">초</span>`;

    if (timeLeft <= 10) {
      $('timer').classList.add('urgent');
    }

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);

  spawnId = setInterval(() => {
    if (running && !paused && mosquitoes.length < 15) {
      makeMosquito();
    }
  }, 2100);

  rafId = requestAnimationFrame(animate);
}

// ===================================
// 게임 시작 / 일시정지 버튼
// ===================================

const gameStartOverlay = $('gameStartOverlay');
const gameStartCenter = $('gameStartCenter');

const pauseBtn = $('pauseBtn');
let paused = false;

pauseBtn.addEventListener('click', () => {
  if (!running) return;

  paused = !paused;

  if (paused) {
    clearInterval(timerId);
    clearInterval(spawnId);
    cancelAnimationFrame(rafId);

    // 일시정지 시 배경음악 정지
    stopBgm();

    pauseBtn.textContent = '▶';
    pauseBtn.setAttribute('aria-label', '게임 이어하기');
    pauseBtn.title = '게임 이어하기';

    $('hint').textContent = '⏸ 잠시 쉬어가세요!';
    $('hint').classList.add('show');

  } else {
    pauseBtn.textContent = '⏸';
    pauseBtn.setAttribute('aria-label', '일시정지');
    pauseBtn.title = '일시정지';

    $('hint').textContent = '숫자 모기를 골라보세요!';
    $('hint').classList.remove('show');

    lastTime = 0;

    // 이어하기 시 배경음악 재생
    startBgm();

    timerId = setInterval(() => {
      timeLeft--;

      $('timer').innerHTML = `${timeLeft}<span class="unit">초</span>`;

      if (timeLeft <= 10) {
        $('timer').classList.add('urgent');
      }

      if (timeLeft <= 0) {
        endGame();
      }
    }, 1000);

    spawnId = setInterval(() => {
      if (running && !paused && mosquitoes.length < 15) {
        makeMosquito();
      }
    }, 2100);

    rafId = requestAnimationFrame(animate);
  }
});

gameStartCenter.addEventListener('click', () => {
  startGame();
});

// ===================================
// 게임 종료
// ===================================

async function endGame() {
  if (!running) return;

  running = false;
  paused = false;

  // 게임 종료 시 배경음악 정지
  stopBgm();

  pauseBtn.disabled = true;
  pauseBtn.textContent = '⏸';

  clearInterval(timerId);
  clearInterval(spawnId);
  cancelAnimationFrame(rafId);

  $('timer').classList.remove('urgent');

  if (score > best) {
    best = score;

    localStorage.setItem('mosquitoBest', best);
    $('best').textContent = best;
  }

  $('modalEmoji').textContent = score >= 200 ? '🏆' : '🦟';
  $('modalKicker').textContent = 'TIME OVER!';
  $('modalTitle').textContent = '작전 종료!';
  $('modalText').textContent = '오늘의 모기 퇴치 결과는?';

  $('finalScore').textContent = `${score}점`;
  $('finalScore').classList.remove('hidden');

  $('modalBtn').textContent = '한 판 더 하기 →';

  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch (error) {
      console.log('전체 화면 해제 실패:', error);
    }
  }

  modal.classList.remove('hidden');

  soundGameOver();
}

// ===================================
// 게임 다시 시작 버튼
// ===================================

$('startBtn').addEventListener('click', () => {
  $('modalEmoji').textContent = '🦟';
  $('modalKicker').textContent = 'READY?';
  $('modalTitle').textContent = '모기 퇴치 대작전';
  $('modalText').textContent = '숫자를 더해 10을 만들면 모기들이 사라져요!';

  $('finalScore').classList.add('hidden');
  $('modalBtn').textContent = '시작하기 →';

  modal.classList.remove('hidden');
});

$('modalBtn').addEventListener('click', startGame);

// ===================================
// 선택 취소 버튼
// ===================================

$('undoBtn').addEventListener('click', () => {
  const m = selected.pop();

  if (m) {
    m.el.classList.remove('selected');
    soundDeselect();
  }

  updateSelection();
});

$('clearBtn').addEventListener('click', () => {
  if (!selected.length) return;

  selected.forEach(m => m.el.classList.remove('selected'));

  selected = [];

  updateSelection();
  soundDeselect();
});

// ===================================
// 소리 켜기 / 끄기
// ===================================

$('soundBtn').addEventListener('click', () => {
  soundOn = !soundOn;

  $('soundBtn').textContent = soundOn ? '🔊' : '🔇';

  $('soundBtn').setAttribute(
    'aria-label',
    soundOn ? '효과음 끄기' : '효과음 켜기'
  );

  if (soundOn) {
    // 게임 중이면 배경음악 다시 시작
    if (running && !paused) {
      startBgm();
    }
  } else {
    // 소리를 끄면 배경음악 정지
    stopBgm();
  }
});

// ===================================
// 화면 크기 변경 대응
// ===================================

window.addEventListener('resize', () => {
  const w = arena.clientWidth;
  const h = arena.clientHeight;

  mosquitoes.forEach(m => {
    m.x = Math.min(m.x, w - 62);
    m.y = Math.min(m.y, h - 75);
  });
});

updateSelection();

// ===================================
// 게임창 확대 / 축소
// ===================================

const expandBtn = document.getElementById('expandBtn');
const arenaWrap = document.querySelector('.arena-wrap');

expandBtn.addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) {
      await arenaWrap.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    console.log('전체 화면 전환을 지원하지 않는 환경입니다.', error);
  }
});

document.addEventListener('fullscreenchange', () => {
  const expanded = document.fullscreenElement === arenaWrap;

  arenaWrap.classList.toggle('is-expanded', expanded);

  expandBtn.textContent = expanded ? '⊗' : '⛶';

  expandBtn.setAttribute(
    'aria-label',
    expanded ? '게임창 축소' : '게임창 확대'
  );
});
