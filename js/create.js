import { uid, toast, escapeHtml, showScreen, LETTERS, generatePin } from './utils.js';
import { saveRoom, setSession } from './sync.js';
import { createPlayer, renderQuestionPreview } from './components.js';
import { enterLobby } from './lobby.js';

/** @typedef {import('./utils.js').Question} Question */

/** @type {Question[]} */
let draftQuestions = [];
/** @type {string|null} */
let editingId = null;

function $(id) { return document.getElementById(id); }

export function initCreate() {
  $('btn-add-question')?.addEventListener('click', () => openEditor(null));
  $('btn-save-question')?.addEventListener('click', saveQuestion);
  $('btn-cancel-edit')?.addEventListener('click', closeEditor);
  $('btn-add-answer')?.addEventListener('click', () => addAnswerRow('', false));
  $('btn-preview-question')?.addEventListener('click', previewCurrent);
  $('btn-launch-quiz')?.addEventListener('click', launchQuiz);
  $('preview-close')?.addEventListener('click', closePreview);
  $('preview-backdrop')?.addEventListener('click', closePreview);
}

export function openCreateScreen() {
  draftQuestions = [];
  editingId = null;
  const title = /** @type {HTMLInputElement} */ ($('quiz-title-input'));
  const host = /** @type {HTMLInputElement} */ ($('host-name-input'));
  if (title) title.value = '';
  if (host) host.value = localStorage.getItem('quizgame_name') || '';

  const saved = localStorage.getItem('quizgame_draft');
  if (saved) {
    try {
      const draft = JSON.parse(saved);
      if (draft.title) title.value = draft.title;
      if (draft.questions?.length) draftQuestions = draft.questions;
    } catch { /* ignore */ }
  }

  closeEditor();
  renderList();
  showScreen('create');
}

/** @param {string|null} id */
function openEditor(id) {
  editingId = id;
  const q = id ? draftQuestions.find(x => x.id === id) : null;

  $('editor-title').textContent = q ? 'Редактировать вопрос' : 'Новый вопрос';
  /** @type {HTMLTextAreaElement} */ ($('q-text')).value = q?.text || '';
  /** @type {HTMLInputElement} */ ($('q-timer')).value = String(q?.timer || 20);
  /** @type {HTMLInputElement} */ ($('q-points')).value = String(q?.points || 1000);

  const ansContainer = $('q-answers');
  ansContainer.innerHTML = '';
  const answers = q?.answers || [
    { id: uid(), text: '', correct: true },
    { id: uid(), text: '', correct: false },
    { id: uid(), text: '', correct: false },
    { id: uid(), text: '', correct: false }
  ];
  answers.forEach(a => addAnswerRow(a.text, a.correct, a.id));

  $('question-editor')?.classList.remove('hidden');
  /** @type {HTMLTextAreaElement} */ ($('q-text')).focus();
}

function closeEditor() {
  $('question-editor')?.classList.add('hidden');
  editingId = null;
}

/** @param {string} text @param {boolean} correct @param {string} [id] */
function addAnswerRow(text, correct, id) {
  const container = $('q-answers');
  if (!container) return;
  if (container.children.length >= 4) { toast('Максимум 4 варианта'); return; }

  const row = document.createElement('div');
  row.className = 'editor-answer-row';
  row.dataset.answerId = id || uid();
  row.innerHTML = `
    <input type="radio" name="correct-answer" ${correct ? 'checked' : ''}>
    <input type="text" class="field__input" placeholder="Вариант ${LETTERS[container.children.length]}" value="${escapeHtml(text)}" maxlength="120">
    <button class="icon-btn icon-btn--danger" type="button" aria-label="Удалить">✕</button>
  `;
  row.querySelector('.icon-btn')?.addEventListener('click', () => {
    if (container.children.length <= 2) { toast('Минимум 2 варианта'); return; }
    row.remove();
  });
  container.appendChild(row);
}

function getEditorData() {
  const text = /** @type {HTMLTextAreaElement} */ ($('q-text')).value.trim();
  if (!text) { toast('Введите текст вопроса', true); return null; }

  const rows = [...$('q-answers').querySelectorAll('.editor-answer-row')];
  if (rows.length < 2) { toast('Добавьте минимум 2 варианта', true); return null; }

  let hasCorrect = false;
  const answers = rows.map(row => {
    const isCorrect = /** @type {HTMLInputElement} */ (row.querySelector('input[type="radio"]')).checked;
    if (isCorrect) hasCorrect = true;
    return {
      id: row.dataset.answerId || uid(),
      text: /** @type {HTMLInputElement} */ (row.querySelector('input[type="text"]')).value.trim(),
      correct: isCorrect
    };
  });

  if (answers.some(a => !a.text)) { toast('Заполните все варианты', true); return null; }
  if (!hasCorrect) { toast('Отметьте правильный ответ', true); return null; }

  return {
    id: editingId || uid(),
    type: 'choice',
    text,
    answers,
    timer: Math.max(5, Math.min(60, parseInt(/** @type {HTMLInputElement} */ ($('q-timer')).value) || 20)),
    points: Math.max(100, parseInt(/** @type {HTMLInputElement} */ ($('q-points')).value) || 1000),
    category: 'Вопрос'
  };
}

function saveQuestion() {
  const data = getEditorData();
  if (!data) return;

  if (editingId) {
    const idx = draftQuestions.findIndex(q => q.id === editingId);
    if (idx >= 0) draftQuestions[idx] = data;
  } else {
    draftQuestions.push(data);
  }

  localStorage.setItem('quizgame_draft', JSON.stringify({
    title: /** @type {HTMLInputElement} */ ($('quiz-title-input')).value,
    questions: draftQuestions
  }));

  closeEditor();
  renderList();
  toast('Вопрос сохранён');
}

function previewCurrent() {
  const data = getEditorData();
  if (!data) return;
  $('preview-content').innerHTML = renderQuestionPreview(data);
  $('preview-modal')?.classList.remove('hidden');
}

function closePreview() {
  $('preview-modal')?.classList.add('hidden');
}

function renderList() {
  const list = $('questions-list');
  if (!list) return;

  $('questions-count').textContent = String(draftQuestions.length);
  /** @type {HTMLButtonElement} */ ($('btn-launch-quiz')).disabled = draftQuestions.length === 0;

  list.innerHTML = draftQuestions.map((q, i) => `
    <div class="question-item" data-id="${q.id}" style="animation-delay:${i * 0.05}s">
      <span class="question-item__num">${i + 1}</span>
      <div class="question-item__body">
        <div class="question-item__text">${escapeHtml(q.text)}</div>
        <div class="question-item__meta">⏱ ${q.timer}с · 🏆 ${q.points} pts · ${q.answers.length} вариантов</div>
      </div>
      <div class="question-item__actions">
        ${i > 0 ? `<button class="icon-btn move-up" data-id="${q.id}" aria-label="Вверх">↑</button>` : ''}
        ${i < draftQuestions.length - 1 ? `<button class="icon-btn move-down" data-id="${q.id}" aria-label="Вниз">↓</button>` : ''}
        <button class="icon-btn edit-q" data-id="${q.id}" aria-label="Редактировать">✎</button>
        <button class="icon-btn icon-btn--danger delete-q" data-id="${q.id}" aria-label="Удалить">✕</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.edit-q').forEach(b => b.addEventListener('click', () => openEditor(b.dataset.id)));
  list.querySelectorAll('.delete-q').forEach(b => b.addEventListener('click', () => {
    draftQuestions = draftQuestions.filter(q => q.id !== b.dataset.id);
    localStorage.setItem('quizgame_draft', JSON.stringify({
      title: /** @type {HTMLInputElement} */ ($('quiz-title-input')).value,
      questions: draftQuestions
    }));
    renderList();
  }));
  list.querySelectorAll('.move-up').forEach(b => b.addEventListener('click', () => moveQuestion(b.dataset.id, -1)));
  list.querySelectorAll('.move-down').forEach(b => b.addEventListener('click', () => moveQuestion(b.dataset.id, 1)));
}

/** @param {string} id @param {number} dir */
function moveQuestion(id, dir) {
  const idx = draftQuestions.findIndex(q => q.id === id);
  const newIdx = idx + dir;
  if (idx < 0 || newIdx < 0 || newIdx >= draftQuestions.length) return;
  [draftQuestions[idx], draftQuestions[newIdx]] = [draftQuestions[newIdx], draftQuestions[idx]];
  renderList();
}

function launchQuiz() {
  const title = /** @type {HTMLInputElement} */ ($('quiz-title-input')).value.trim() || 'Моя викторина';
  const hostName = /** @type {HTMLInputElement} */ ($('host-name-input')).value.trim();
  if (!hostName) { toast('Введите ваше имя', true); return; }
  if (draftQuestions.length === 0) { toast('Добавьте хотя бы один вопрос', true); return; }

  localStorage.setItem('quizgame_name', hostName);
  localStorage.setItem('quizgame_draft', JSON.stringify({ title, questions: draftQuestions }));

  const pin = generatePin();
  const host = createPlayer(hostName);
  host.isHost = true;

  saveRoom({
    pin,
    hostId: host.id,
    quiz: { title, questions: [...draftQuestions] },
    players: [host],
    status: 'lobby',
    currentQuestion: 0,
    questionStartedAt: null,
    answers: {},
    createdAt: Date.now()
  });

  setSession({ playerId: host.id, pin, isHost: true, mode: 'multi' });
  enterLobby(pin);
}
