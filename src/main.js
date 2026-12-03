
import './style.css';
import { TossAds } from '@apps-in-toss/web-framework';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="game-shell">
    <header class="topbar">
      <div class="score-header">
        <div class="current-score" id="score">0</div>
        <div class="best-score">👑 <span id="best">0</span></div>
      </div>
    </header>

    <section class="arena-wrap">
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
    </section>

    <footer class="game-footer">
      <button class="settings-btn" id="settingsBtn" aria-label="설정 열기">⚙</button>

      <div class="sum-display" id="sum">
        0 <small>/ 10</small>
      </div>

      <div class="timer-area">
        <div class="timer-heading">
          <span>남은 시간</span>
          <strong id="timer">60초</strong>
        </div>
        <div class="time-track">
          <div class="time-gauge" id="timeGauge"></div>
        </div>
      </div>
    </footer>
  </main>
  <div id="toss-banner-ad" class="toss-banner-ad"></div>
  <div class="settings-modal hidden" id="settingsModal">
    <div class="settings-card">
      <button class="settings-close" id="settingsCloseBtn" aria-label="닫기">✕</button>
      <div class="settings-emoji">⚙️</div>
      <h2>게임 설정</h2>

      <div class="setting-row">
        <span>🔔 효과음</span>
        <button class="toggle-btn active" id="effectSoundToggle">ON</button>
      </div>

      <div class="setting-row">
        <span>🎵 배경음</span>
        <button class="toggle-btn active" id="bgmToggle">ON</button>
      </div>

      <button class="settings-restart-btn" id="settingsRestartBtn">
        ↻ 게임 다시 시작
      </button>
    </div>
  </div>

  <div class="modal hidden" id="modal">
    <div class="modal-card">
      <div class="modal-emoji" id="modalEmoji">🦟</div>
      <div class="modal-kicker" id="modalKicker">GAME OVER</div>
      <h2 id="modalTitle">게임 종료!</h2>
      <p id="modalText">모기 퇴치 대작전이 끝났어요!</p>
      <div class="modal-score hidden" id="finalScore"></div>
      <button class="main-btn" id="modalBtn">다시 시작하기 <span>→</span></button>
    </div>
  </div>
`;

const $ = (selector) => document.querySelector(selector);

const arena = $('#arena');
const layer = $('#mosquitoLayer');
const floatLayer = $('#floatLayer');
const modal = $('#modal');

const scoreEl = $('#score');
const bestEl = $('#best');
const timerEl = $('#timer');
const timeGauge = $('#timeGauge');
const sumEl = $('#sum');
const hint = $('#hint');

const gameStartOverlay = $('#gameStartOverlay');
const settingsModal = $('#settingsModal');

let mosquitoes = [];
let selected = [];
let score = 0;
let timeLeft = 60;
let running = false;
let paused = false;

let timerId = null;
let spawnId = null;
let rafId = null;
let lastTime = 0;

let effectSoundOn = true;
let bgmOn = true;

let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;

const GAME_TIME = 60;
const MAX_MOSQUITOES = 15;

let best = Number(localStorage.getItem('mosquitoBest') || 0);
bestEl.textContent = best;

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function total() {
  return selected.reduce((sum, mosquito) => sum + mosquito.value, 0);
}

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function playSound(notes, type = 'square', volume = 0.07) {
  if (!effectSoundOn) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  notes.forEach(([frequency, duration, delay = 0]) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    const start = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(start);
    oscillator.stop(start + duration);
  });
}

function soundSelect() {
  playSound([[560, 0.08]], 'sine', 0.045);
}

function soundDeselect() {
  playSound([[360, 0.08]], 'sine', 0.04);
}

function soundFail() {
  playSound([[250, 0.13], [180, 0.18, 0.12]], 'triangle', 0.06);
}

function soundSuccess() {
  playSound([
    [520, 0.12],
    [660, 0.12, 0.1],
    [820, 0.2, 0.2]
  ], 'sine', 0.07);
}

function soundGameOver() {
  playSound([
    [440, 0.2],
    [350, 0.25, 0.2],
    [260, 0.35, 0.45]
  ], 'triangle', 0.055);
}

const bgmNotes = [392, 494, 587, 494, 440, 523, 659, 523];

function playBgmNote() {
  if (!bgmOn || !running || paused) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const frequency = bgmNotes[bgmStep % bgmNotes.length];
  bgmStep++;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;

  const start = ctx.currentTime;
  gain.gain.setValueAtTime(0.012, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(start);
  oscillator.stop(start + 0.17);
}

function startBgm() {
  stopBgm();

  if (!bgmOn || !running || paused) return;

  bgmStep = 0;
  playBgmNote();
  bgmTimer = setInterval(playBgmNote, 420);
}

function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function updateSelection() {
  const value = total();

  sumEl.innerHTML = `${value} <small>/ 10</small>`;
  sumEl.classList.toggle('sum-complete', value === 10);
  sumEl.classList.toggle('sum-over', value > 10);
}

function updateTimer() {
  timerEl.textContent = `${timeLeft}초`;

  const percentage = Math.max(0, (timeLeft / GAME_TIME) * 100);
  timeGauge.style.width = `${percentage}%`;

  timerEl.classList.toggle('urgent', timeLeft <= 10);
  timeGauge.classList.toggle('urgent', timeLeft <= 10);
}

function setHint(message, show = false) {
  hint.textContent = message;
  hint.classList.toggle('show', show);

  if (!show) {
    hint.classList.remove('show');
  }
}

function makeMosquito(value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mosquito';
  button.setAttribute('aria-label', `숫자 ${value} 모기`);

  button.innerHTML = `
    <span class="wing wing-left"></span>
    <span class="wing wing-right"></span>
    <span class="bug-body">
      <span class="bug-face">•ᴗ•</span>
      <b>${value}</b>
    </span>
    <span class="bug-legs">⌁⌁</span>
  `;

  const rect = arena.getBoundingClientRect();

  const mosquito = {
    element: button,
    value,
    x: random(15, Math.max(20, rect.width - 75)),
    y: random(65, Math.max(80, rect.height - 80)),
    vx: random(-0.45, 0.45),
    vy: random(-0.4, 0.4),
    phase: random(0, Math.PI * 2),
    selected: false
  };

  button.style.transform = `translate(${mosquito.x}px, ${mosquito.y}px)`;

  button.addEventListener('click', () => {
    if (!running || paused) return;
    selectMosquito(mosquito);
  });

  layer.appendChild(button);
  mosquitoes.push(mosquito);

  return mosquito;
}

function randomValue() {
  const number = Math.random();

  if (number < 0.13) return 1;
  if (number < 0.20) return 9;
  if (number < 0.27) return 8;

  return Math.floor(random(2, 8));
}

function spawnMosquito() {
  if (!running || paused) return;
  if (mosquitoes.length >= MAX_MOSQUITOES) return;

  makeMosquito(randomValue());
}

function removeMosquito(mosquito) {
  const index = mosquitoes.indexOf(mosquito);

  if (index !== -1) {
    mosquitoes.splice(index, 1);
  }

  mosquito.element.remove();
}

function showFloat(text, x, y, kind = '') {
  const float = document.createElement('div');
  float.className = `float-text ${kind}`;
  float.textContent = text;
  float.style.left = `${x}px`;
  float.style.top = `${y}px`;

  floatLayer.appendChild(float);

  setTimeout(() => float.remove(), 900);
}

function selectMosquito(mosquito) {
  if (mosquito.selected) {
    mosquito.selected = false;
    mosquito.element.classList.remove('selected');
    selected = selected.filter(item => item !== mosquito);

    soundDeselect();
    updateSelection();
    return;
  }

  const nextTotal = total() + mosquito.value;

  if (nextTotal > 10) {
    selected.forEach(item => {
      item.selected = false;
      item.element.classList.remove('selected');
    });

    selected = [];
    updateSelection();

    setHint('앗! 10을 넘었어요. 다시 골라보세요!', true);
    soundFail();
    return;
  }

  mosquito.selected = true;
  mosquito.element.classList.add('selected');
  selected.push(mosquito);

  soundSelect();
  updateSelection();

  if (nextTotal === 10) {
    const victims = [...selected];
    const points = victims.length * 10 + 10;

    score += points;
    scoreEl.textContent = score;

    victims.forEach(victim => {
      const x = victim.x + 25;
      const y = victim.y + 10;

      victim.element.classList.add('popped');
      showFloat('팡! ✨', x, y, 'pop-score');
    });

    showFloat(`+${points}점`, arena.clientWidth / 2, arena.clientHeight / 2, 'big-score');

    setTimeout(() => {
      victims.forEach(removeMosquito);
    }, 260);

    selected = [];
    updateSelection();

    soundSuccess();
    setHint('잡았다! 참 잘했어요! 🎉', true);

    if (mosquitoes.length < 13) {
      setTimeout(spawnMosquito, 300);
      setTimeout(spawnMosquito, 550);
    }
  } else {
    setHint('숫자의 합을 10으로 만들어 보세요!');
  }
}

function animate(timestamp) {
  if (!running || paused) return;

  const delta = lastTime ? Math.min(timestamp - lastTime, 32) : 16;
  lastTime = timestamp;

  const width = arena.clientWidth;
  const height = arena.clientHeight;

  mosquitoes.forEach(mosquito => {
    if (mosquito.selected) return;

    mosquito.phase += delta * 0.003;

    mosquito.x += mosquito.vx * (delta / 16);
    mosquito.y += mosquito.vy * (delta / 16);

    mosquito.x += Math.sin(mosquito.phase) * 0.35;
    mosquito.y += Math.cos(mosquito.phase * 1.3) * 0.3;

    if (mosquito.x < 0 || mosquito.x > width - 58) {
      mosquito.vx *= -1;
      mosquito.x = Math.max(0, Math.min(width - 58, mosquito.x));
    }

    if (mosquito.y < 55 || mosquito.y > height - 65) {
      mosquito.vy *= -1;
      mosquito.y = Math.max(55, Math.min(height - 65, mosquito.y));
    }

    mosquito.element.style.transform =
      `translate(${mosquito.x}px, ${mosquito.y}px) rotate(${Math.sin(mosquito.phase) * 7}deg)`;
  });

  rafId = requestAnimationFrame(animate);
}

function clearGameTimers() {
  if (timerId) clearInterval(timerId);
  if (spawnId) clearInterval(spawnId);
  if (rafId) cancelAnimationFrame(rafId);

  timerId = null;
  spawnId = null;
  rafId = null;
}

function startGameTimers() {
  clearGameTimers();

  timerId = setInterval(() => {
    if (!running || paused) return;

    timeLeft = Math.max(0, timeLeft - 1);
    updateTimer();

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);

  spawnId = setInterval(spawnMosquito, 2100);

  lastTime = 0;
  rafId = requestAnimationFrame(animate);
}

function pauseGame() {
  if (!running || paused) return;

  paused = true;
  clearGameTimers();
  stopBgm();
}

function resumeGame() {
  if (!running || !paused) return;

  paused = false;
  startGameTimers();
  startBgm();
}

function startGame() {
  clearGameTimers();
  stopBgm();

  mosquitoes.forEach(mosquito => mosquito.element.remove());

  mosquitoes = [];
  selected = [];

  score = 0;
  timeLeft = GAME_TIME;
  running = true;
  paused = false;

  scoreEl.textContent = '0';
  updateSelection();
  updateTimer();

  layer.innerHTML = '';
  floatLayer.innerHTML = '';

  setHint('숫자 모기를 골라보세요!');
  gameStartOverlay.classList.add('hidden');
  modal.classList.add('hidden');
  settingsModal.classList.add('hidden');

  for (let i = 0; i < 8; i++) {
    makeMosquito(randomValue());
  }

  startGameTimers();
  startBgm();
}

function endGame() {
  if (!running) return;

  running = false;
  paused = false;

  clearGameTimers();
  stopBgm();

  if (score > best) {
    best = score;
    localStorage.setItem('mosquitoBest', String(best));
    bestEl.textContent = best;
  }

  $('#modalEmoji').textContent = '🏆';
  $('#modalKicker').textContent = 'GAME OVER';
  $('#modalTitle').textContent = '게임 종료!';
  $('#modalText').textContent = '오늘도 모기 퇴치에 성공했나요?';
  $('#finalScore').textContent = `${score}점`;
  $('#finalScore').classList.remove('hidden');
  $('#modalBtn').innerHTML = '다시 도전하기 <span>→</span>';

  modal.classList.remove('hidden');
  soundGameOver();
}

function openSettings() {
  const wasRunning = running && !paused;

  settingsModal.dataset.wasRunning = wasRunning ? 'true' : 'false';

  if (wasRunning) {
    pauseGame();
  }

  settingsModal.classList.remove('hidden');
}

function closeSettings() {
  settingsModal.classList.add('hidden');

  if (settingsModal.dataset.wasRunning === 'true') {
    resumeGame();
  }
}

function updateToggle(button, enabled) {
  button.textContent = enabled ? 'ON' : 'OFF';
  button.classList.toggle('active', enabled);
  button.setAttribute('aria-pressed', String(enabled));
}

$('#gameStartCenter').addEventListener('click', startGame);
$('#modalBtn').addEventListener('click', startGame);

$('#settingsBtn').addEventListener('click', openSettings);
$('#settingsCloseBtn').addEventListener('click', closeSettings);

settingsModal.addEventListener('click', event => {
  if (event.target === settingsModal) {
    closeSettings();
  }
});

$('#effectSoundToggle').addEventListener('click', () => {
  effectSoundOn = !effectSoundOn;
  updateToggle($('#effectSoundToggle'), effectSoundOn);

  if (effectSoundOn) {
    soundSelect();
  }
});

$('#bgmToggle').addEventListener('click', () => {
  bgmOn = !bgmOn;
  updateToggle($('#bgmToggle'), bgmOn);

  if (bgmOn && running && !paused) {
    startBgm();
  } else {
    stopBgm();
  }
});

$('#settingsRestartBtn').addEventListener('click', startGame);

window.addEventListener('resize', () => {
  const width = arena.clientWidth;
  const height = arena.clientHeight;

  mosquitoes.forEach(mosquito => {
    mosquito.x = Math.max(0, Math.min(width - 58, mosquito.x));
    mosquito.y = Math.max(55, Math.min(height - 65, mosquito.y));
  });
});

updateSelection();
updateTimer();
updateToggle($('#effectSoundToggle'), effectSoundOn);
updateToggle($('#bgmToggle'), bgmOn);

// 토스 인앱 배너 광고
function initializeTossBanner() {
  const bannerContainer = $('#toss-banner-ad');

  if (!bannerContainer) return;

  // 토스 광고 SDK 지원 여부 확인
  if (
    !TossAds.initialize.isSupported() ||
    !TossAds.attachBanner.isSupported()
  ) {
    console.log('현재 환경에서는 토스 배너 광고를 지원하지 않습니다.');
    return;
  }

  // 광고 SDK 초기화
  TossAds.initialize({
    callbacks: {
      onInitialized: () => {
        console.log('토스 광고 SDK 초기화 성공');

        try {
          // 테스트 배너 광고 부착
          $('#app').classList.add('has-toss-banner');
          const banner = TossAds.attachBanner(
            'ait.v2.live.6d3ee3bb4fc5456c',
            bannerContainer,
            {
              theme: 'auto',
              tone: 'blackAndWhite',
              variant: 'expanded',

              callbacks: {
                onAdRendered: (payload) => {
                  console.log('배너 광고 렌더링 성공:', payload);
                },

                onAdImpression: (payload) => {
                  console.log('배너 광고 노출:', payload);
                },

                onAdViewable: (payload) => {
                  console.log('배너 광고 노출 기록:', payload);
                },

                onAdClicked: (payload) => {
                  console.log('배너 광고 클릭:', payload);
                },

                onNoFill: (payload) => {
                  console.log('표시할 광고가 없습니다:', payload);
                  $('#app').classList.remove('has-toss-banner');
                },

                onAdFailedToRender: (payload) => {
                  console.error('배너 광고 표시 실패:', payload);
                }
              }
            }
          );

          if (banner) {
            // 광고 영역을 확보해 게임과 겹치지 않도록 함
            $('#app').classList.add('has-toss-banner');
          }
        } catch (error) {
          console.error('배너 광고 부착 오류:', error);
        }
      },

      onInitializationFailed: (error) => {
        console.error('토스 광고 SDK 초기화 실패:', error);
      }
    }
  });
}

initializeTossBanner();