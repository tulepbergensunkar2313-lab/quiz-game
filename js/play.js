import { LETTERS, calcPoints, showScreen, sortPlayers, delay } from './utils.js';
import { loadRoom, saveRoom, getSession, watchRoom, setSession } from './sync.js';
import { renderLeaderboard, createPlayer } from './components.js';
import { generatePin } from './utils.js';

/** @type {(() => void)|null} */
let unwatch = null;
/** @type {number|null} */
let timerInterval = null;
/** @type {boolean} */
let answered = false;
/** @type {string|null} */
let activePin = null;
/** @type {boolean} */
let countdownRunning = false;

const CIRCUMFERENCE = 2 * Math.PI * 24;

function $(id) { return document.getElementById(id); }

export function initPlay() {
  $('btn-next-question')?.addEventListener('click', hostNextQuestion);
}

/** @param {string} pin */
export function startGame(pin) {
  cleanup();
  activePin = pin;
  answered = false;
  countdownRunning = false;
  showScreen('play');
  unwatch = watchRoom(pin, onRoomUpdate);
  onRoomUpdate();
}

/** @param {import('./utils.js').Quiz} quiz @param {string} playerName */
export function startSoloGame(quiz, playerName) {
  const pin = generatePin();
  const player = createPlayer(playerName);
  saveRoom({
    pin,
    hostId: player.id,
    quiz,
    players: [player],
    status: 'countdown',
    currentQuestion: 0,
    questionStartedAt: null,
    answers: {},
    createdAt: Date.now()
  });
  setSession({ playerId: player.id, pin, isHost: true, mode: 'solo' });
  startGame(pin);
}

function onRoomUpdate() {
  if (!activePin) return;
  const room = loadRoom(activePin);
  if (!room) return;

  const session = getSession();
  const q = room.quiz.questions[room.currentQuestion];

  if (room.status === 'finished') {
    const pin = activePin;
    cleanup();
    import('./results.js').then(m => m.showResults(pin));
    return;
  }

  if (room.status === 'countdown') {
    if (!countdownRunning) runCountdown(room);
    return;
  }

  if (room.status === 'question' && q) {
    renderQuestion(room, q, session?.playerId);
    startTimer(room, q);
    renderBoard(room, session?.playerId);
    $('btn-next-question')?.classList.add('hidden');
    return;
  }

  if (room.status === 'reveal' && q) {
    stopTimer();
    showReveal(room, q, session?.playerId);
    renderBoard(room, session?.playerId, true);

    const isHost = session?.playerId === room.hostId;
    const nextBtn = /** @type {HTMLButtonElement} */ ($('btn-next-question'));
    if (isHost) {
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = room.currentQuestion >= room.quiz.questions.length - 1
        ? 'Показать результаты →'
        : 'Следующий вопрос →';
    } else {
      nextBtn.classList.add('hidden');
    }
  }
}

/** @param {import('./utils.js').Room} room */
async function runCountdown(room) {
  countdownRunning = true;
  const overlay = $('countdown-overlay');
  const numEl = $('countdown-number');
  overlay?.classList.remove('hidden');

  for (let i = 3; i >= 1; i--) {
    if (numEl) {
      numEl.textContent = String(i);
      numEl.style.animation = 'none';
      void numEl.offsetHeight;
      numEl.style.animation = '';
    }
    await delay(900);
  }

  overlay?.classList.add('hidden');
  countdownRunning = false;

  const session = getSession();
  if (session?.playerId === room.hostId) {
    const r = loadRoom(room.pin);
    if (r && r.status === 'countdown') {
      r.status = 'question';
      r.questionStartedAt = Date.now();
      r.answers = {};
      saveRoom(r);
    }
  }
}

/** @param {import('./utils.js').Room} room @param {import('./utils.js').Question} q @param {string|undefined} myId */
function renderQuestion(room, q, myId) {
  const idx = room.currentQuestion;
  const total = room.quiz.questions.length;

  $('play-q-num').textContent = `${idx + 1} / ${total}`;
  $('play-q-points').textContent = `${q.points} pts`;
  $('play-category').textContent = q.category || 'Вопрос';
  $('play-question-text').textContent = q.text;

  const alreadyAnswered = !!(myId && room.answers[myId]);
  if (!alreadyAnswered) answered = false;

  const container = $('play-answers');
  container.innerHTML = q.answers.map((a, i) => `
    <button class="answer-card answer-card--${LETTERS[i].toLowerCase()}" data-index="${i}" ${answered || alreadyAnswered ? 'disabled' : ''}>
      <span class="answer-card__letter">${LETTERS[i]}</span>
      <span>${a.text}</span>
    </button>
  `).join('');

  if (!answered && !alreadyAnswered) {
    container.querySelectorAll('.answer-card').forEach(btn => {
      btn.addEventListener('click', () => submitAnswer(room.pin, parseInt(btn.dataset.index || '0')));
    });
  }

  if (!alreadyAnswered) {
    $('play-feedback')?.classList.add('hidden');
  }
}

/** @param {string} pin @param {number} index */
function submitAnswer(pin, index) {
  if (answered) return;

  const session = getSession();
  if (!session) return;

  const room = loadRoom(pin);
  if (!room || room.status !== 'question') return;
  if (room.answers[session.playerId]) return;

  answered = true;
  const q = room.quiz.questions[room.currentQuestion];
  const elapsed = room.questionStartedAt ? Date.now() - room.questionStartedAt : 0;
  const timeLeft = Math.max(0, q.timer * 1000 - elapsed);
  const isCorrect = q.answers[index]?.correct;
  const points = isCorrect ? calcPoints(q.points, timeLeft, q.timer * 1000) : 0;

  room.answers[session.playerId] = { index, timeMs: elapsed, points };
  saveRoom(room);

  $('play-answers')?.querySelector(`[data-index="${index}"]`)?.classList.add('answer-card--selected');
  $('play-answers')?.querySelectorAll('.answer-card').forEach(b => { b.disabled = true; });

  if (session.playerId === room.hostId) checkAllAnswered(room);
}

/** @param {import('./utils.js').Room} room */
function checkAllAnswered(room) {
  const r = loadRoom(room.pin);
  if (!r || r.status !== 'question') return;

  const q = r.quiz.questions[r.currentQuestion];
  const elapsed = r.questionStartedAt ? Date.now() - r.questionStartedAt : 0;
  const allAnswered = r.players.every(p => r.answers[p.id]);

  if (allAnswered || elapsed >= q.timer * 1000) revealQuestion(r);
}

/** @param {import('./utils.js').Room} room */
function revealQuestion(room) {
  const latest = loadRoom(room.pin);
  if (!latest || latest.status !== 'question') return;
  room = latest;
  stopTimer();
  const q = room.quiz.questions[room.currentQuestion];

  room.players.forEach(p => {
    const ans = room.answers[p.id];
    if (ans && q.answers[ans.index]?.correct) {
      p.score += ans.points;
      p.correct += 1;
    }
  });

  room.status = 'reveal';
  saveRoom(room);
}

/** @param {import('./utils.js').Room} room @param {import('./utils.js').Question} q @param {string|undefined} myId */
function showReveal(room, q, myId) {
  answered = true;
  const correctIdx = q.answers.findIndex(a => a.correct);
  const myAnswer = myId ? room.answers[myId] : null;
  const isCorrect = !!(myAnswer && q.answers[myAnswer.index]?.correct);

  $('play-answers')?.querySelectorAll('.answer-card').forEach((btn, i) => {
    btn.disabled = true;
    btn.classList.remove('answer-card--selected', 'answer-card--correct', 'answer-card--wrong', 'answer-card--reveal');
    if (i === correctIdx) btn.classList.add('answer-card--correct');
    else if (myAnswer && i === myAnswer.index) btn.classList.add('answer-card--wrong');
  });

  const feedback = $('play-feedback');
  feedback?.classList.remove('hidden', 'play-feedback--correct', 'play-feedback--wrong');
  feedback?.classList.add(isCorrect ? 'play-feedback--correct' : 'play-feedback--wrong');

  $('play-feedback-icon').textContent = isCorrect ? '🎉' : '😅';
  $('play-feedback-text').textContent = isCorrect ? 'Верно! Отличная работа!' : myAnswer ? 'Неправильно' : 'Время вышло!';
  $('play-feedback-hint').textContent = q.hint || '';

  const bonus = $('play-feedback-bonus');
  if (isCorrect && myAnswer) {
    bonus.textContent = `+${myAnswer.points} очков (бонус за скорость!)`;
    bonus.classList.remove('hidden');
  } else {
    bonus.classList.add('hidden');
  }
}

/** @param {import('./utils.js').Room} room @param {import('./utils.js').Question} q */
function startTimer(room, q) {
  stopTimer();
  const circle = /** @type {SVGCircleElement} */ ($('timer-circle'));
  const valueEl = $('timer-value');
  const ring = $('timer-ring');
  const totalMs = q.timer * 1000;

  if (circle) {
    circle.style.strokeDasharray = String(CIRCUMFERENCE);
    circle.style.strokeDashoffset = '0';
  }

  const tick = () => {
    const r = loadRoom(room.pin);
    if (!r || r.status !== 'question') { stopTimer(); return; }

    const elapsed = r.questionStartedAt ? Date.now() - r.questionStartedAt : 0;
    const left = Math.max(0, totalMs - elapsed);
    const secs = Math.ceil(left / 1000);

    if (valueEl) valueEl.textContent = String(secs);
    if (circle) circle.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - left / totalMs));
    ring?.classList.toggle('timer-ring--urgent', secs <= 5);

    const session = getSession();
    if (left <= 0) {
      stopTimer();
      if (session?.playerId === r.hostId) revealQuestion(r);
    } else if (session?.playerId === r.hostId) {
      checkAllAnswered(r);
    }
  };

  tick();
  timerInterval = window.setInterval(tick, 100);
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

/** @param {import('./utils.js').Room} room @param {string|undefined} myId @param {boolean} [animate] */
function renderBoard(room, myId, animate = false) {
  renderLeaderboard($('leaderboard'), room.players, myId || null, animate);

  const sorted = sortPlayers(room.players);
  const rank = sorted.findIndex(p => p.id === myId) + 1;
  const rankEl = $('sidebar-my-rank');
  if (myId && rank > 0) {
    rankEl?.classList.remove('hidden');
    $('my-rank-value').textContent = String(rank);
  } else {
    rankEl?.classList.add('hidden');
  }
}

function hostNextQuestion() {
  const session = getSession();
  if (!session?.isHost || !activePin) return;

  const room = loadRoom(activePin);
  if (!room || room.status !== 'reveal') return;

  if (room.currentQuestion >= room.quiz.questions.length - 1) {
    room.status = 'finished';
    saveRoom(room);
    return;
  }

  room.currentQuestion += 1;
  room.status = 'question';
  room.questionStartedAt = Date.now();
  room.answers = {};
  answered = false;
  saveRoom(room);
}

export function cleanup() {
  stopTimer();
  if (unwatch) { unwatch(); unwatch = null; }
  activePin = null;
  countdownRunning = false;
}
