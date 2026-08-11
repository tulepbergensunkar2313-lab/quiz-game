/** @typedef {import('./utils.js').Room} Room */

const CHANNEL_NAME = 'quizgame_sync';
const ROOM_PREFIX = 'quizgame_room_';
const SESSION_KEY = 'quizgame_session';

/** @type {BroadcastChannel|null} */
let channel = null;

/** @type {Set<(room: Room|null) => void>} */
const listeners = new Set();

export function initSync() {
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (e) => {
      if (e.data?.type === 'room_update' && e.data.pin) {
        notify(e.data.pin);
      }
    };
  }
  window.addEventListener('storage', (e) => {
    if (e.key?.startsWith(ROOM_PREFIX)) {
      const pin = e.key.replace(ROOM_PREFIX, '');
      notify(pin);
    }
  });
}

/** @param {string} pin @param {(room: Room|null) => void} cb */
export function subscribe(pin, cb) {
  const wrapper = () => cb(loadRoom(pin));
  listeners.add(wrapper);
  return () => listeners.delete(wrapper);
}

/** @param {string} pin */
function notify(pin) {
  const room = loadRoom(pin);
  listeners.forEach(fn => fn(room));
}

/** @param {string} pin @returns {Room|null} */
export function loadRoom(pin) {
  try {
    const raw = localStorage.getItem(ROOM_PREFIX + pin);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

/** @param {Room} room */
export function saveRoom(room) {
  localStorage.setItem(ROOM_PREFIX + room.pin, JSON.stringify(room));
  channel?.postMessage({ type: 'room_update', pin: room.pin });
  notify(room.pin);
}

/** @param {string} pin */
export function deleteRoom(pin) {
  localStorage.removeItem(ROOM_PREFIX + pin);
}

/** @typedef {{ playerId: string, pin: string, isHost: boolean, mode: 'multi'|'solo' }} Session */

/** @returns {Session|null} */
export function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

/** @param {Session|null} session */
export function setSession(session) {
  if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(SESSION_KEY);
}

/** @param {string} pin @param {(room: Room) => void} cb @returns {() => void} */
export function watchRoom(pin, cb) {
  const handler = () => {
    const room = loadRoom(pin);
    if (room) cb(room);
  };
  if (typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (e) => {
      if (e.data?.type === 'room_update' && e.data.pin === pin) handler();
    };
    window.addEventListener('storage', (e) => {
      if (e.key === ROOM_PREFIX + pin) handler();
    });
    handler();
    return () => { ch.close(); };
  }
  const interval = setInterval(handler, 800);
  handler();
  return () => clearInterval(interval);
}
