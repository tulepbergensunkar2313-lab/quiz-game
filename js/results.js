import { showScreen, sortPlayers } from './utils.js';
import { loadRoom, getSession } from './sync.js';
import { renderPodium, renderLeaderboard, renderPlayerStats } from './components.js';
import { cleanup as cleanupPlay } from './play.js';
import { leaveLobby } from './lobby.js';

function $(id) { return document.getElementById(id); }

export function initResults() {
  $('btn-play-again')?.addEventListener('click', onPlayAgain);
  $('btn-go-home')?.addEventListener('click', onGoHome);
}

/** @param {string} pin */
export async function showResults(pin) {
  const { cleanup } = await import('./play.js');
  const { leaveLobby } = await import('./lobby.js');
  cleanup();
  leaveLobby();

  const room = loadRoom(pin);
  if (!room) return;

  const session = getSession();
  const myId = session?.playerId;
  const me = room.players.find(p => p.id === myId);
  const total = room.quiz.questions.length;
  const sorted = sortPlayers(room.players);

  showScreen('results');

  $('results-subtitle').textContent = room.quiz.title;
  renderPodium($('podium'), room.players);

  if (me) {
    $('results-stats').innerHTML = renderPlayerStats(me, total);
  } else if (sorted[0]) {
    $('results-stats').innerHTML = renderPlayerStats(sorted[0], total);
  }

  renderLeaderboard($('results-leaderboard'), room.players, myId || null);

  $('results-stats').querySelectorAll('.stat-box__value').forEach((el, i) => {
    el.style.animationDelay = `${i * 0.1}s`;
  });
}

function onPlayAgain() {
  const session = getSession();
  if (!session) { onGoHome(); return; }

  if (session.mode === 'solo') {
    import('./default-quiz.js').then(({ getDefaultQuiz }) => {
      import('./play.js').then(({ startSoloGame }) => {
        const name = localStorage.getItem('quizgame_name') || 'Игрок';
        startSoloGame(getDefaultQuiz(), name);
      });
    });
    return;
  }

  const room = loadRoom(session.pin);
  if (room && session.isHost) {
    room.status = 'lobby';
    room.currentQuestion = 0;
    room.answers = {};
    room.questionStartedAt = null;
    room.players.forEach(p => { p.score = 0; p.correct = 0; });
    import('./sync.js').then(({ saveRoom }) => {
      saveRoom(room);
      import('./lobby.js').then(({ enterLobby }) => enterLobby(session.pin));
    });
  } else {
    onGoHome();
  }
}

function onGoHome() {
  cleanupPlay();
  leaveLobby();
  import('./sync.js').then(({ setSession }) => setSession(null));
  showScreen('home');
}
