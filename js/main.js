import { showScreen, toast } from './utils.js';
import { initSync, loadRoom, saveRoom, setSession, getSession } from './sync.js';
import { createPlayer } from './components.js';
import { initCreate, openCreateScreen } from './create.js';
import { initLobby, enterLobby } from './lobby.js';
import { initPlay, startSoloGame, cleanup as cleanupPlay } from './play.js';
import { initResults } from './results.js';
import { getDefaultQuiz } from './default-quiz.js';
import { leaveLobby } from './lobby.js';

function $(id) { return document.getElementById(id); }

function initHome() {
  $('btn-create-game')?.addEventListener('click', () => openCreateScreen());
  $('btn-join-game')?.addEventListener('click', toggleJoinForm);
  $('btn-quick-play')?.addEventListener('click', onQuickPlay);
  $('btn-join-submit')?.addEventListener('click', onJoinSubmit);

  $('join-pin-input')?.addEventListener('input', (e) => {
    const input = /** @type {HTMLInputElement} */ (e.target);
    input.value = input.value.replace(/\D/g, '').slice(0, 6);
  });

  $('btn-back')?.addEventListener('click', onBack);
}

function toggleJoinForm() {
  $('join-inline')?.classList.toggle('hidden');
  if (!$('join-inline')?.classList.contains('hidden')) {
    /** @type {HTMLInputElement} */ ($('join-pin-input')).focus();
    const savedName = localStorage.getItem('quizgame_name');
    if (savedName) /** @type {HTMLInputElement} */ ($('join-name-input')).value = savedName;
  }
}

function onQuickPlay() {
  const name = localStorage.getItem('quizgame_name') || prompt('Введите ваше имя:', 'Игрок');
  if (!name?.trim()) return;
  localStorage.setItem('quizgame_name', name.trim());
  cleanupPlay();
  leaveLobby();
  setSession(null);
  startSoloGame(getDefaultQuiz(), name.trim());
}

function onJoinSubmit() {
  const pin = /** @type {HTMLInputElement} */ ($('join-pin-input')).value.trim();
  const name = /** @type {HTMLInputElement} */ ($('join-name-input')).value.trim();

  if (pin.length !== 6) { toast('PIN должен содержать 6 цифр', true); return; }
  if (!name) { toast('Введите ваше имя', true); return; }

  const room = loadRoom(pin);
  if (!room) { toast('Игра с таким PIN не найдена', true); return; }
  if (room.status !== 'lobby') { toast('Игра уже началась', true); return; }

  const existing = room.players.find(p => p.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    setSession({ playerId: existing.id, pin, isHost: existing.id === room.hostId, mode: 'multi' });
    localStorage.setItem('quizgame_name', name);
    $('join-inline')?.classList.add('hidden');
    enterLobby(pin);
    toast(`С возвращением, ${name}!`);
    return;
  }

  const player = createPlayer(name);
  room.players.push(player);
  saveRoom(room);

  setSession({ playerId: player.id, pin, isHost: false, mode: 'multi' });
  localStorage.setItem('quizgame_name', name);
  $('join-inline')?.classList.add('hidden');
  enterLobby(pin);
  toast(`Вы присоединились к игре!`);
}

function onBack() {
  cleanupPlay();
  leaveLobby();
  const session = getSession();
  if (session?.mode === 'multi' && !session.isHost && session.pin) {
    const room = loadRoom(session.pin);
    if (room && room.status === 'lobby') {
      room.players = room.players.filter(p => p.id !== session.playerId);
      saveRoom(room);
    }
  }
  setSession(null);
  showScreen('home');
  $('join-inline')?.classList.add('hidden');
}

function restoreSession() {
  const session = getSession();
  if (!session) return;

  const room = loadRoom(session.pin);
  if (!room) { setSession(null); return; }

  if (room.status === 'lobby') {
    enterLobby(session.pin);
  } else if (room.status === 'finished') {
    import('./results.js').then(m => m.showResults(session.pin));
  } else {
    import('./play.js').then(m => m.startGame(session.pin));
  }
}

function init() {
  initSync();
  initHome();
  initCreate();
  initLobby();
  initPlay();
  initResults();
  restoreSession();
}

init();
