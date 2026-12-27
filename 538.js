const STORAGE_WRONG = 'ielts_538_wrong_v1';
const STORAGE_THEME = 'ielts_vocab_theme_v1';
const STORAGE_SKIN = 'ielts_vocab_skin_v1';
const SKINS = [
  { id: 'paper', label: '🎨 纸感' },
  { id: 'glass', label: '🎨 玻璃' },
  { id: 'duo', label: '🎨 多巴胺' }
];
const ROUND_SIZE = 10;

const state = {
  items: [],
  wrongIds: new Set(),
  mode: 'quiz', // 'quiz' | 'cards'
  tier: 'all',  // 'all' | '1' | '2' | '3' | 'wrong'
  theme: 'light',

  // Quiz state
  roundDone: 0,
  roundCorrect: 0,
  combo: 0,
  currentQ: null,
  answered: false,

  // Cards state
  search: '',
  maskSyns: false
};

const el = {
  themeColorMeta: document.getElementById('themeColorMeta'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  skinToggleBtn: document.getElementById('skinToggleBtn'),
  comboChip: document.getElementById('comboChip'),
  modeSwitch: document.getElementById('modeSwitch'),
  tierSelect: document.getElementById('tierSelect'),
  progressFill: document.getElementById('progressFill'),
  progressText: document.getElementById('progressText'),

  quizView: document.getElementById('quizView'),
  qTier: document.getElementById('qTier'),
  qDir: document.getElementById('qDir'),
  qPromptBox: document.getElementById('qPromptBox'),
  qWord: document.getElementById('qWord'),
  qHint: document.getElementById('qHint'),
  qOptions: document.getElementById('qOptions'),
  qReveal: document.getElementById('qReveal'),
  qFullWord: document.getElementById('qFullWord'),
  qFullMeaning: document.getElementById('qFullMeaning'),
  qAllSyns: document.getElementById('qAllSyns'),
  qNote: document.getElementById('qNote'),
  qNextBtn: document.getElementById('qNextBtn'),

  cardsView: document.getElementById('cardsView'),
  cSearch: document.getElementById('cSearch'),
  cMaskToggle: document.getElementById('cMaskToggle'),
  cGrid: document.getElementById('cGrid'),

  clearOverlay: document.getElementById('clearOverlay'),
  clearEmoji: document.getElementById('clearEmoji'),
  clearTitle: document.getElementById('clearTitle'),
  clearDesc: document.getElementById('clearDesc'),
  clearNextBtn: document.getElementById('clearNextBtn'),
  toast: document.getElementById('toast')
};

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 1800);
}

function applySkin(s) {
  const found = SKINS.find((x) => x.id === s) || SKINS[0];
  state.skin = found.id;
  document.documentElement.setAttribute('data-skin', found.id);
  el.skinToggleBtn.textContent = found.label;
  localStorage.setItem(STORAGE_SKIN, found.id);
}

function applyTheme(t) {
  state.theme = t === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  el.themeToggleBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  el.themeColorMeta.setAttribute('content', state.theme === 'dark' ? '#111317' : '#f6f5f1');
  localStorage.setItem(STORAGE_THEME, state.theme);
}

function saveWrongIds() {
  localStorage.setItem(STORAGE_WRONG, JSON.stringify([...state.wrongIds]));
  updateWrongOptionLabel();
}

function updateWrongOptionLabel() {
  const opt = el.tierSelect.querySelector('option[value="wrong"]');
  if (opt) opt.textContent = `错题本 (${state.wrongIds.size})`;
}

function getPool() {
  if (state.tier === 'wrong') {
    const list = state.items.filter((i) => state.wrongIds.has(i.id));
    return list.length > 0 ? list : state.items;
  }
  if (['1', '2', '3'].includes(state.tier)) {
    return state.items.filter((i) => String(i.tier) === state.tier);
  }
  return state.items;
}

function updateComboUI() {
  if (state.combo >= 3) {
    el.comboChip.textContent = `🔥 ${state.combo}连击`;
    el.comboChip.classList.remove('hidden');
  } else {
    el.comboChip.classList.add('hidden');
  }
}

/* ========== MODE 1: QUIZ ========== */
function nextQuizQuestion() {
  const pool = getPool();
  if (pool.length < 4) {
    el.qWord.textContent = '当前分组词数不足 4 个';
    el.qOptions.innerHTML = '';
    return;
  }

  const target = pool[Math.floor(Math.random() * pool.length)];
  const reverse = Math.random() < 0.45; // 45% reverse direction (synonym -> keyword)
  const correctSyn = target.synonyms[Math.floor(Math.random() * target.synonyms.length)];

  const distractors = [];
  const usedWords = new Set([target.word.toLowerCase(), ...target.synonyms.map((s) => s.toLowerCase())]);
  const shuffledAll = shuffle(state.items);
  for (const item of shuffledAll) {
    if (distractors.length >= 3) break;
    if (item.id === target.id) continue;
    const candidate = reverse
      ? item.word
      : item.synonyms[Math.floor(Math.random() * item.synonyms.length)];
    if (!candidate || usedWords.has(candidate.toLowerCase())) continue;
    usedWords.add(candidate.toLowerCase());
    distractors.push(candidate);
  }

  const promptText = reverse ? correctSyn : target.word;
  const answerText = reverse ? target.word : correctSyn;
  const options = shuffle([answerText, ...distractors]);

  state.currentQ = { target, reverse, promptText, answerText, options };
  state.answered = false;

  el.qTier.textContent = target.tierName;
  el.qDir.textContent = reverse ? '反向：替换词 → 考点词' : '正向：考点词 → 替换词';
  el.qWord.textContent = promptText;
  el.qHint.textContent = '点一下偷看中文提示';
  el.qReveal.classList.add('hidden');

  el.qOptions.innerHTML = options
    .map((opt) => `<button type="button" class="opt-btn" data-opt="${esc(opt)}">${esc(opt)}</button>`)
    .join('');

  const pct = Math.round((state.roundDone / ROUND_SIZE) * 100);
  el.progressFill.style.width = `${pct}%`;
  el.progressText.textContent = `本轮 ${state.roundDone} / ${ROUND_SIZE}`;
}

function handleQuizAnswer(btn) {
  if (state.answered || !state.currentQ) return;
  state.answered = true;
  const chosen = btn.dataset.opt;
  const { target, answerText } = state.currentQ;
  const isRight = chosen === answerText;

  el.qOptions.querySelectorAll('.opt-btn').forEach((b) => {
    if (b.dataset.opt === answerText) b.classList.add('correct');
    else if (b === btn && !isRight) b.classList.add('wrong');
  });

  state.roundDone++;
  if (isRight) {
    state.roundCorrect++;
    state.combo++;
    if (state.wrongIds.has(target.id)) {
      state.wrongIds.delete(target.id);
      saveWrongIds();
    }
  } else {
    state.combo = 0;
    state.wrongIds.add(target.id);
    saveWrongIds();
    showToast('已加入错题本，稍后重点复习');
  }
  updateComboUI();

  el.qFullWord.textContent = `${target.word} ${target.pos || ''}`;
  el.qFullMeaning.textContent = target.meaning;
  el.qAllSyns.innerHTML = target.synonyms.map((s) => `<span class="syn-pill">${esc(s)}</span>`).join('');
  if (target.note) {
    el.qNote.textContent = `考点提示：${target.note}`;
    el.qNote.classList.remove('hidden');
  } else {
    el.qNote.classList.add('hidden');
  }
  el.qReveal.classList.remove('hidden');

  const pct = Math.round((state.roundDone / ROUND_SIZE) * 100);
  el.progressFill.style.width = `${pct}%`;
  el.progressText.textContent = `本轮 ${state.roundDone} / ${ROUND_SIZE}`;
}

/* ========== MODE 2: BUBBLE CARDS ========== */
function renderCards() {
  const q = state.search.trim().toLowerCase();
  const list = getPool().filter((item) => {
    if (!q) return true;
    return (
      item.word.toLowerCase().includes(q) ||
      item.meaning.toLowerCase().includes(q) ||
      item.synonyms.some((s) => s.toLowerCase().includes(q))
    );
  });

  el.progressFill.style.width = '100%';
  el.progressText.textContent = `共 ${list.length} 组替换`;

  const display = list.slice(0, 150);
  el.cGrid.innerHTML = display
    .map(
      (item) => `
      <article class="syn-card">
        <div class="syn-card-head">
          <div>
            <span class="syn-card-word">${esc(item.word)}</span>
            <span class="syn-card-pos">${esc(item.pos)}</span>
          </div>
          <span class="tier-pill">${esc(item.tierName)}</span>
        </div>
        <div class="syn-card-meaning">${esc(item.meaning)}</div>
        <div class="syn-bubbles syn-wrap ${state.maskSyns ? 'masked' : ''}" data-syn-wrap="1">
          ${item.synonyms.map((s) => `<span class="syn-pill">${esc(s)}</span>`).join('')}
        </div>
        ${item.note ? `<div class="note-banner">考点提示：${esc(item.note)}</div>` : ''}
      </article>`
    )
    .join('');
}

function switchMode(mode) {
  state.mode = mode;
  el.modeSwitch.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  el.quizView.classList.toggle('hidden', mode !== 'quiz');
  el.cardsView.classList.toggle('hidden', mode !== 'cards');

  if (mode === 'quiz') {
    state.roundDone = 0;
    state.roundCorrect = 0;
    nextQuizQuestion();
  } else {
    renderCards();
  }
}

function bindEvents() {
  el.themeToggleBtn.addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
  el.skinToggleBtn.addEventListener('click', () => {
    const idx = SKINS.findIndex((x) => x.id === state.skin);
    const next = SKINS[(idx + 1) % SKINS.length];
    applySkin(next.id);
    showToast('已切换皮肤：' + next.label);
  });

  el.modeSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (btn) switchMode(btn.dataset.mode);
  });

  el.tierSelect.addEventListener('change', () => {
    state.tier = el.tierSelect.value;
    if (state.tier === 'wrong' && state.wrongIds.size === 0) {
      showToast('错题本目前为空，先刷几道题吧');
    }
    switchMode(state.mode);
  });

  el.qPromptBox.addEventListener('click', () => {
    if (!state.currentQ) return;
    el.qHint.textContent = `${state.currentQ.target.pos || ''} ${state.currentQ.target.meaning}`;
  });

  el.qOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.opt-btn');
    if (btn) handleQuizAnswer(btn);
  });

  el.qNextBtn.addEventListener('click', () => {
    if (state.roundDone >= ROUND_SIZE) {
      const acc = Math.round((state.roundCorrect / ROUND_SIZE) * 100);
      el.clearEmoji.textContent = acc >= 80 ? '🎉' : '💪';
      el.clearTitle.textContent = `本轮 ${ROUND_SIZE} 题完成！`;
      el.clearDesc.textContent = `正确率 ${acc}%（对 ${state.roundCorrect} / ${ROUND_SIZE}）`;
      el.clearNextBtn.textContent = '再来 10 题 →';
      el.clearOverlay.classList.remove('hidden');
    } else {
      nextQuizQuestion();
    }
  });

  el.clearNextBtn.addEventListener('click', () => {
    el.clearOverlay.classList.add('hidden');
    state.roundDone = 0;
    state.roundCorrect = 0;
    nextQuizQuestion();
  });

  el.cSearch.addEventListener('input', () => {
    state.search = el.cSearch.value;
    renderCards();
  });
  el.cMaskToggle.addEventListener('change', () => {
    state.maskSyns = el.cMaskToggle.checked;
    renderCards();
  });
  el.cGrid.addEventListener('click', (e) => {
    const wrap = e.target.closest('[data-syn-wrap]');
    if (wrap && wrap.classList.contains('masked')) wrap.classList.toggle('revealed');
  });
}

async function init() {
  applySkin(localStorage.getItem(STORAGE_SKIN) || 'paper');
  applyTheme(localStorage.getItem(STORAGE_THEME) || 'light');
  try {
    const savedWrong = JSON.parse(localStorage.getItem(STORAGE_WRONG) || '[]');
    if (Array.isArray(savedWrong)) state.wrongIds = new Set(savedWrong);
  } catch (_) {}

  bindEvents();

  const res = await fetch('./data/538.json');
  const data = await res.json();
  state.items = data.items || [];
  updateWrongOptionLabel();
  switchMode('quiz');
}

init();
