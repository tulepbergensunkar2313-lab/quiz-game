import { LETTERS, avatarColor, avatarInitial, escapeHtml, sortPlayers } from './utils.js';

/** @typedef {import('./utils.js').Player} Player */

/** @param {Player} player @param {boolean} [isHost] */
export function renderPlayerCard(player, isHost = false) {
  const el = document.createElement('div');
  el.className = `player-card${isHost ? ' player-card--host' : ''}`;
  el.dataset.playerId = player.id;
  el.innerHTML = `
    <div class="player-avatar" style="background:${player.color}">${escapeHtml(avatarInitial(player.name))}</div>
    <span class="player-card__name">${escapeHtml(player.name)}</span>
    ${isHost ? '<span class="player-card__badge">Ведущий</span>' : ''}
  `;
  return el;
}

/** @param {HTMLElement} container @param {Player[]} players @param {string} hostId */
export function renderPlayerGrid(container, players, hostId) {
  const existing = new Set([...container.querySelectorAll('.player-card')].map(c => c.dataset.playerId));
  const current = new Set(players.map(p => p.id));

  container.querySelectorAll('.player-card').forEach(c => {
    if (!current.has(c.dataset.playerId)) c.remove();
  });

  players.forEach(p => {
    if (!existing.has(p.id)) {
      container.appendChild(renderPlayerCard(p, p.id === hostId));
    }
  });
}

/** @param {HTMLElement} container @param {Player[]} players @param {string|null} myId @param {boolean} [animate] */
export function renderLeaderboard(container, players, myId, animate = false) {
  const sorted = sortPlayers(players);
  const prevScores = new Map([...container.querySelectorAll('.lb-row')].map(r => [r.dataset.playerId, r.querySelector('.lb-score')?.textContent]));

  container.innerHTML = sorted.map((p, i) => {
    const rank = i + 1;
    const isMe = p.id === myId;
    const rankClass = rank <= 3 ? ` lb-rank--${rank}` : '';
    const prevScore = prevScores.get(p.id);
    const scoreChanged = animate && prevScore && prevScore !== String(p.score);
    return `
      <div class="lb-row${isMe ? ' lb-row--me' : ''}${scoreChanged ? ' lb-row--moved' : ''}" data-player-id="${p.id}">
        <span class="lb-rank${rankClass}">${rank}</span>
        <div class="lb-avatar" style="background:${p.color}">${escapeHtml(avatarInitial(p.name))}</div>
        <span class="lb-name">${escapeHtml(p.name)}</span>
        <span class="lb-score${scoreChanged ? ' lb-score--pop' : ''}">${p.score}</span>
      </div>
    `;
  }).join('');
}

/** @param {import('./utils.js').Question} q */
export function renderQuestionPreview(q) {
  const correctIdx = q.answers.findIndex(a => a.correct);
  return `
    <span class="category-pill">${escapeHtml(q.category || 'Вопрос')}</span>
    <h3 style="font-size:1.1rem;font-weight:700;margin:0.75rem 0">${escapeHtml(q.text)}</h3>
    <div class="play-answers" style="pointer-events:none">
      ${q.answers.map((a, i) => `
        <div class="answer-card answer-card--${LETTERS[i].toLowerCase()}${i === correctIdx ? ' answer-card--correct' : ''}">
          <span class="answer-card__letter">${LETTERS[i]}</span>
          <span>${escapeHtml(a.text)}</span>
        </div>
      `).join('')}
    </div>
    <p style="margin-top:0.75rem;font-size:0.85rem;color:var(--text-muted)">⏱ ${q.timer}с · 🏆 ${q.points} pts</p>
  `;
}

/** @param {HTMLElement} container @param {Player[]} players */
export function renderPodium(container, players) {
  const sorted = sortPlayers(players);
  const top3 = [sorted[1], sorted[0], sorted[2]].filter(Boolean);
  const places = [
    { data: sorted[1], cls: '2', medal: '🥈' },
    { data: sorted[0], cls: '1', medal: '🥇' },
    { data: sorted[2], cls: '3', medal: '🥉' }
  ].filter(p => p.data);

  container.innerHTML = places.map(({ data, cls, medal }) => `
    <div class="podium-place podium-place--${cls}">
      <div class="podium-place__avatar" style="background:${data.color}">${escapeHtml(avatarInitial(data.name))}</div>
      <span class="podium-place__name">${escapeHtml(data.name)}</span>
      <span class="podium-place__score">${data.score} pts</span>
      <div class="podium-place__stand">${medal}</div>
    </div>
  `).join('');
}

/** @param {Player} player @param {number} totalQuestions */
export function renderPlayerStats(player, totalQuestions) {
  const pct = totalQuestions > 0 ? Math.round((player.correct / totalQuestions) * 100) : 0;
  return `
    <div class="results-stats">
      <div class="stat-box"><span class="stat-box__value">${player.score}</span><span class="stat-box__label">Очки</span></div>
      <div class="stat-box"><span class="stat-box__value">${player.correct}/${totalQuestions}</span><span class="stat-box__label">Верно</span></div>
      <div class="stat-box"><span class="stat-box__value">${pct}%</span><span class="stat-box__label">Точность</span></div>
    </div>
  `;
}

/** @param {string} name @returns {Player} */
export function createPlayer(name) {
  return {
    id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
    name: name.trim(),
    color: avatarColor(name),
    score: 0,
    correct: 0
  };
}
