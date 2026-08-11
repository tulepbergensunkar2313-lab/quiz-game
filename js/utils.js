/** @typedef {{ id: string, text: string, correct: boolean }} Answer */
/** @typedef {{ id: string, type: 'choice', text: string, answers: Answer[], timer: number, points: number, category?: string, hint?: string }} Question */
/** @typedef {{ title: string, questions: Question[] }} Quiz */
/** @typedef {{ id: string, name: string, color: string, score: number, correct: number, isHost?: boolean }} Player */
/** @typedef {{ pin: string, hostId: string, quiz: Quiz, players: Player[], status: 'lobby'|'countdown'|'question'|'reveal'|'finished', currentQuestion: number, questionStartedAt: number|null, answers: Record<string, { index: number, timeMs: number, points: number }>, createdAt: number }} Room */

export const LETTERS = ['A', 'B', 'C', 'D'];
export const ANSWER_COLORS = ['a', 'b', 'c', 'd'];

const AVATAR_COLORS = [
  '#7c3aed', '#ec4899', '#06b6d4', '#f59e0b', '#10b981',
  '#ef4444', '#3b82f6', '#8b5cf6', '#14b8a6', '#f97316'
];

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function generatePin() {
  let pin;
  do {
    pin = String(Math.floor(100000 + Math.random() * 900000));
  } while (localStorage.getItem(`quizgame_room_${pin}`));
  return pin;
}

/** @param {string} name */
export function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/** @param {string} name */
export function avatarInitial(name) {
  return (name.trim()[0] || '?').toUpperCase();
}

/** @param {string} pin */
export function formatPin(pin) {
  return pin.length === 6 ? `${pin.slice(0, 3)} ${pin.slice(3)}` : pin;
}

/** @param {number} base @param {number} timeLeft @param {number} totalTime */
export function calcPoints(base, timeLeft, totalTime) {
  if (totalTime <= 0) return base;
  const ratio = Math.max(0, timeLeft / totalTime);
  return Math.round(base * (0.5 + 0.5 * ratio));
}

/** @param {Player[]} players */
export function sortPlayers(players) {
  return [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

/** @param {string} msg @param {boolean} [isError] */
export function toast(msg, isError = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('toast--error', isError);
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2800);
}

/** @param {number} ms */
export function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/** @param {string} screenId */
export function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('screen--active'));
  const screen = document.getElementById(`screen-${screenId}`);
  if (screen) screen.classList.add('screen--active');

  const backBtn = document.getElementById('btn-back');
  if (backBtn) backBtn.classList.toggle('hidden', screenId === 'home');

  document.getElementById('main')?.scrollTo(0, 0);
}

export function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
