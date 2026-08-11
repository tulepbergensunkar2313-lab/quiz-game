import { formatPin, showScreen, toast } from './utils.js';
import { loadRoom, saveRoom, getSession, watchRoom } from './sync.js';
import { renderPlayerGrid } from './components.js';
import { startGame } from './play.js';

/** @type {(() => void)|null} */
let unwatch = null;

function $(id) { return document.getElementById(id); }

export function initLobby() {
  $('btn-start-game')?.addEventListener('click', onStartGame);
}

/** @param {string} pin */
export function enterLobby(pin) {
  if (unwatch) unwatch();

  const session = getSession();
  showScreen('lobby');

  const render = () => {
    const room = loadRoom(pin);
    if (!room) { toast('Комната не найдена', true); showScreen('home'); return; }

    $('lobby-pin').textContent = formatPin(room.pin);
    $('lobby-quiz-title').textContent = room.quiz.title;
    $('lobby-quiz-count').textContent = String(room.quiz.questions.length);
    $('lobby-player-count').textContent = String(room.players.length);

    const grid = $('lobby-players');
    const empty = $('lobby-empty');
    if (room.players.length === 0) {
      grid.innerHTML = '';
      empty?.classList.remove('hidden');
    } else {
      empty?.classList.add('hidden');
      renderPlayerGrid(grid, room.players, room.hostId);
    }

    const isHost = session?.playerId === room.hostId;
    $('btn-start-game')?.classList.toggle('hidden', !isHost);
    $('lobby-waiting')?.classList.toggle('hidden', isHost);
    $('lobby-status-text').textContent = room.status === 'lobby'
      ? `Ожидание игроков... (${room.players.length})`
      : 'Игра начинается...';

    if (room.status === 'countdown' || room.status === 'question' || room.status === 'reveal') {
      if (unwatch) { unwatch(); unwatch = null; }
      startGame(pin);
    } else if (room.status === 'finished') {
      if (unwatch) { unwatch(); unwatch = null; }
      import('./results.js').then(m => m.showResults(pin));
    }
  };

  render();
  unwatch = watchRoom(pin, render);
}

function onStartGame() {
  const session = getSession();
  if (!session) return;

  const room = loadRoom(session.pin);
  if (!room || room.hostId !== session.playerId) return;
  if (room.players.length === 0) { toast('Нужен хотя бы один игрок', true); return; }
  if (room.quiz.questions.length === 0) { toast('Нет вопросов', true); return; }

  room.status = 'countdown';
  room.currentQuestion = 0;
  room.answers = {};
  room.players.forEach(p => { p.score = 0; p.correct = 0; });
  saveRoom(room);
}

export function leaveLobby() {
  if (unwatch) { unwatch(); unwatch = null; }
}
