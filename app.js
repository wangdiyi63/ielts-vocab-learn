const STORAGE_KEY_STATUS = 'ielts_vocab_statuses_v1';
const STORAGE_KEY_NOTES = 'ielts_vocab_notes_v1';
const STORAGE_KEY_PREFS = 'ielts_vocab_prefs_v1';
const STORAGE_KEY_CHECKIN = 'ielts_vocab_checkin_v1';
const STORAGE_KEY_THEME = 'ielts_vocab_theme_v1';
const STORAGE_KEY_SKIN = 'ielts_vocab_skin_v1';
const STORAGE_KEY_CUSTOM = 'ielts_vocab_custom_v1';
const CUSTOM_CHAPTER_TITLE = '★ 我的自录生词';
const SKINS = [
  { id: 'paper', name: '书院纸感' },
  { id: 'glass', name: 'iOS毛玻璃' },
  { id: 'duo', name: '立体多巴胺' }
];

const EBBINGHAUS_INTERVALS = [1, 2, 4, 7, 15, 30];
const SPRINT_SIZE = 10;

const state = {
  baseWords: [],
  customWords: [],
  words: [],
  wordMap: new Map(),
  examples: {},
  statuses: {},
  notes: {},
  checkins: {},
  totalWords: 0,
  editingWord: null,

  scope: 'daily',
  dailySize: 40,
  dayIndex: 1,
  chapter: 'ALL',
  reviewLimit: 0,
  statusFilter: 'all',
  search: '',
  viewMode: 'flashcard',
  hideMeaning: false,
  clozeMode: false,
  drawerOpen: false,
  theme: 'light',
  skin: 'paper',

  reviewQueue: [],
  fcIndex: 0,
  fcRevealed: false,
  sprintDone: 0,
  combo: 0
};

const el = {
  themeColorMeta: document.getElementById('themeColorMeta'),
  streakPill: document.getElementById('streakPill'),
  streakDays: document.getElementById('streakDays'),
  openAddWordBtn: document.getElementById('openAddWordBtn'),
  skinToggleBtn: document.getElementById('skinToggleBtn'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  addWordOverlay: document.getElementById('addWordOverlay'),
  addModalTitle: document.getElementById('addModalTitle'),
  closeAddWordBtn: document.getElementById('closeAddWordBtn'),
  addTabSwitch: document.getElementById('addTabSwitch'),
  singleAddForm: document.getElementById('singleAddForm'),
  batchAddForm: document.getElementById('batchAddForm'),
  cwWord: document.getElementById('cwWord'),
  cwLookupBtn: document.getElementById('cwLookupBtn'),
  cwMeaning: document.getElementById('cwMeaning'),
  cwSensePicker: document.getElementById('cwSensePicker'),
  cwPhonetic: document.getElementById('cwPhonetic'),
  cwEnDef: document.getElementById('cwEnDef'),
  cwExEn: document.getElementById('cwExEn'),
  cwExZh: document.getElementById('cwExZh'),
  cwNote: document.getElementById('cwNote'),
  cwAddToReview: document.getElementById('cwAddToReview'),
  cwSaveBtn: document.getElementById('cwSaveBtn'),
  cwBatchText: document.getElementById('cwBatchText'),
  cwBatchAddToReview: document.getElementById('cwBatchAddToReview'),
  cwBatchSaveBtn: document.getElementById('cwBatchSaveBtn'),
  drawerToggleBtn: document.getElementById('drawerToggleBtn'),
  filterDrawer: document.getElementById('filterDrawer'),
  todayStudiedCount: document.getElementById('todayStudiedCount'),
  statKnown: document.getElementById('statKnown'),
  statMastered: document.getElementById('statMastered'),
  weekDots: document.getElementById('weekDots'),
  dueBadge: document.getElementById('dueBadge'),

  scopeMode: document.getElementById('scopeMode'),
  dailyControls: document.getElementById('dailyControls'),
  chapterControls: document.getElementById('chapterControls'),
  reviewControls: document.getElementById('reviewControls'),
  reviewBanner: document.getElementById('reviewBanner'),
  fcTodayCount: document.getElementById('fcTodayCount'),
  fcTomorrowCount: document.getElementById('fcTomorrowCount'),
  fcDayAfterCount: document.getElementById('fcDayAfterCount'),

  dailySizeSelect: document.getElementById('dailySizeSelect'),
  daySelect: document.getElementById('daySelect'),
  prevDayBtn: document.getElementById('prevDayBtn'),
  nextDayBtn: document.getElementById('nextDayBtn'),
  chapterSelect: document.getElementById('chapterSelect'),
  reviewLimitSelect: document.getElementById('reviewLimitSelect'),
  searchInput: document.getElementById('searchInput'),
  viewMode: document.getElementById('viewMode'),

  statusFilter: document.getElementById('statusFilter'),
  cntAll: document.getElementById('cntAll'),
  cntUnlearned: document.getElementById('cntUnlearned'),
  cntUnknown: document.getElementById('cntUnknown'),
  cntFuzzy: document.getElementById('cntFuzzy'),
  cntKnown: document.getElementById('cntKnown'),

  hideMeaningToggle: document.getElementById('hideMeaningToggle'),
  clozeToggle: document.getElementById('clozeToggle'),
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  importFile: document.getElementById('importFile'),

  groupProgressFill: document.getElementById('groupProgressFill'),
  groupProgressText: document.getElementById('groupProgressText'),

  listView: document.getElementById('listView'),
  flashcardView: document.getElementById('flashcardView'),
  flashcardBox: document.getElementById('flashcardBox'),
  fcSprintPill: document.getElementById('fcSprintPill'),
  fcChapter: document.getElementById('fcChapter'),
  fcCounter: document.getElementById('fcCounter'),
  fcMemoryMeta: document.getElementById('fcMemoryMeta'),
  fcWordWrap: document.getElementById('fcWordWrap'),
  fcWord: document.getElementById('fcWord'),
  fcPhonetic: document.getElementById('fcPhonetic'),
  fcRevealArea: document.getElementById('fcRevealArea'),
  fcRevealBtn: document.getElementById('fcRevealBtn'),
  fcBack: document.getElementById('fcBack'),
  fcMeaning: document.getElementById('fcMeaning'),
  fcExamples: document.getElementById('fcExamples'),
  fcNoteInput: document.getElementById('fcNoteInput'),
  hintUnknown: document.getElementById('hintUnknown'),
  hintFuzzy: document.getElementById('hintFuzzy'),
  hintKnown: document.getElementById('hintKnown'),
  fcPrevBtn: document.getElementById('fcPrevBtn'),
  fcNextBtn: document.getElementById('fcNextBtn'),

  sprintOverlay: document.getElementById('sprintOverlay'),
  sprintEmoji: document.getElementById('sprintEmoji'),
  sprintTitle: document.getElementById('sprintTitle'),
  sprintDesc: document.getElementById('sprintDesc'),
  sprintContinueBtn: document.getElementById('sprintContinueBtn'),
  comboBanner: document.getElementById('comboBanner'),
  toast: document.getElementById('toast')
};

function formatDateLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function todayStr() {
  return formatDateLocal(new Date());
}

function addDays(dateStr, days) {
  const parts = dateStr.split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + days);
  return formatDateLocal(d);
}

function diffDays(fromStr, toStr) {
  const a = fromStr.split('-').map(Number);
  const b = toStr.split('-').map(Number);
  const da = new Date(a[0], a[1] - 1, a[2]);
  const db = new Date(b[0], b[1] - 1, b[2]);
  return Math.round((db - da) / 86400000);
}

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.toast.classList.add('hidden'), 1800);
}

function showCombo(n) {
  el.comboBanner.textContent = '🔥 连对 ' + n + ' 词！状态拉满';
  el.comboBanner.classList.remove('hidden');
  clearTimeout(showCombo._timer);
  showCombo._timer = setTimeout(() => el.comboBanner.classList.add('hidden'), 1700);
}

function launchConfetti() {
  const colors = ['#2563eb', '#16a34a', '#f59e0b', '#ec4899', '#8b5cf6'];
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.42;
  for (let i = 0; i < 28; i++) {
    const dot = document.createElement('div');
    dot.className = 'confetti-piece';
    dot.style.left = cx + 'px';
    dot.style.top = cy + 'px';
    dot.style.background = colors[i % colors.length];
    const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.3;
    const dist = 70 + Math.random() * 140;
    dot.style.setProperty('--tx', Math.round(Math.cos(angle) * dist) + 'px');
    dot.style.setProperty('--ty', Math.round(Math.sin(angle) * dist + 40) + 'px');
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 1150);
  }
}

function syncThemeColorMeta() {
  const map = {
    paper: { light: '#f8f5ee', dark: '#0f1114' },
    glass: { light: '#edf2fa', dark: '#080d18' },
    duo: { light: '#f5f7fb', dark: '#131f24' }
  };
  const c = (map[state.skin] || map.paper)[state.theme];
  el.themeColorMeta.setAttribute('content', c);
}

function applySkin(skin) {
  const found = SKINS.find((s) => s.id === skin) || SKINS[0];
  state.skin = found.id;
  document.documentElement.setAttribute('data-skin', found.id);
  localStorage.setItem(STORAGE_KEY_SKIN, found.id);
  syncThemeColorMeta();
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  el.themeToggleBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem(STORAGE_KEY_THEME, state.theme);
  syncThemeColorMeta();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
}

function formatSentence(sentence, word, isCloze) {
  const safe = escapeHtml(sentence);
  const cleanWord = word.trim();
  if (!cleanWord) return safe;

  const parts = cleanWord.split(/\s+/).map(escapeRegex);
  const pattern =
    parts.length === 1
      ? '\\b(' + parts[0] + '(?:s|es|ed|d|ing|er|est|ly)?)\\b'
      : '\\b(' + parts.join('\\s+') + ')\\b';

  try {
    const regex = new RegExp(pattern, 'gi');
    return safe.replace(regex, (match) => {
      if (isCloze) {
        return '<span class="cloze-blank" data-answer="' + escapeHtml(match) + '" title="点击显示原词">______</span>';
      }
      return '<mark class="hl-word">' + match + '</mark>';
    });
  } catch (_) {
    return safe;
  }
}

function normalizeRecord(rec) {
  if (!rec || !rec.status) return null;
  if (typeof rec.stage === 'number' && typeof rec.nextReview === 'string') return rec;
  const baseDate = rec.updatedAt ? rec.updatedAt.slice(0, 10) : todayStr();
  if (rec.status === 'known') {
    return { status: 'known', stage: 1, nextReview: addDays(baseDate, 1), lapses: 0, updatedAt: rec.updatedAt || new Date().toISOString() };
  }
  if (rec.status === 'fuzzy') {
    return { status: 'fuzzy', stage: 1, nextReview: addDays(baseDate, 1), lapses: 1, updatedAt: rec.updatedAt || new Date().toISOString() };
  }
  return { status: 'unknown', stage: 0, nextReview: todayStr(), lapses: 1, updatedAt: rec.updatedAt || new Date().toISOString() };
}

function getRecord(word) { return state.statuses[word] || null; }
function getWordStatus(word) { return state.statuses[word]?.status || 'none'; }

function calculateStreak() {
  const today = todayStr();
  let cur = (state.checkins[today] || 0) > 0 ? today : addDays(today, -1);
  let streak = 0;
  while ((state.checkins[cur] || 0) > 0) {
    streak++;
    cur = addDays(cur, -1);
  }
  return streak;
}

function renderWeekDots() {
  const today = todayStr();
  const labels = ['日', '一', '二', '三', '四', '五', '六'];
  let html = '';
  for (let i = -6; i <= 0; i++) {
    const dStr = addDays(today, i);
    const parts = dStr.split('-').map(Number);
    const wd = labels[new Date(parts[0], parts[1] - 1, parts[2]).getDay()];
    const count = state.checkins[dStr] || 0;
    const cls = 'day-dot' + (count > 0 ? ' lit' : '') + (i === 0 ? ' today-ring' : '');
    html += '<div class="day-dot-wrap" title="' + dStr + '：' + count + '词"><span class="' + cls + '"></span><span>' + wd + '</span></div>';
  }
  el.weekDots.innerHTML = html;
}

function getDueWordsSorted() {
  const today = todayStr();
  const due = [];
  for (const w of state.words) {
    const rec = state.statuses[w.word];
    if (!rec || !rec.nextReview) continue;
    if (rec.nextReview <= today) due.push({ item: w, rec });
  }
  due.sort((a, b) => {
    const aStub = (a.rec.lapses || 0) >= 3 || a.rec.status === 'unknown' ? 1 : 0;
    const bStub = (b.rec.lapses || 0) >= 3 || b.rec.status === 'unknown' ? 1 : 0;
    if (aStub !== bStub) return bStub - aStub;
    if (a.rec.nextReview !== b.rec.nextReview) return a.rec.nextReview < b.rec.nextReview ? -1 : 1;
    return (a.rec.stage || 0) - (b.rec.stage || 0);
  });
  const limit = state.reviewLimit > 0 ? state.reviewLimit : due.length;
  return due.slice(0, limit).map((x) => x.item);
}

function rebuildReviewQueue() {
  state.reviewQueue = getDueWordsSorted().map((w) => w.word);
}

function getForecastCounts() {
  const today = todayStr();
  const tomorrow = addDays(today, 1);
  const dayAfter = addDays(today, 2);
  let cToday = 0, cTomorrow = 0, cDayAfter = 0;
  for (const key of Object.keys(state.statuses)) {
    const rec = state.statuses[key];
    if (!rec || !rec.nextReview) continue;
    if (rec.nextReview <= today) cToday++;
    else if (rec.nextReview === tomorrow) cTomorrow++;
    else if (rec.nextReview === dayAfter) cDayAfter++;
  }
  return { cToday, cTomorrow, cDayAfter };
}

function getBaseGroupWords() {
  if (state.scope === 'review') {
    const items = [];
    for (const wStr of state.reviewQueue) {
      const obj = state.wordMap.get(wStr);
      if (obj) items.push(obj);
    }
    return items;
  }
  if (state.scope === 'daily') {
    const start = (state.dayIndex - 1) * state.dailySize;
    return state.words.slice(start, start + state.dailySize);
  }
  if (state.chapter === 'ALL') return state.words;
  return state.words.filter((w) => w.title === state.chapter);
}

function getFilteredWords() {
  const base = getBaseGroupWords();
  const q = state.search.trim().toLowerCase();
  return base.filter((item) => {
    if (q) {
      const hitWord = item.word.toLowerCase().includes(q);
      const hitMeaning = item.meaning.toLowerCase().includes(q);
      if (!hitWord && !hitMeaning) return false;
    }
    const st = getWordStatus(item.word);
    if (state.statusFilter === 'unlearned') return st === 'none';
    if (state.statusFilter === 'unknown') return st === 'unknown';
    if (state.statusFilter === 'fuzzy') return st === 'fuzzy';
    if (state.statusFilter === 'known') return st === 'known';
    return true;
  });
}

function populateDaySelect() {
  const totalDays = Math.max(1, Math.ceil(state.words.length / state.dailySize));
  if (state.dayIndex > totalDays) state.dayIndex = totalDays;
  let html = '';
  for (let d = 1; d <= totalDays; d++) {
    const start = (d - 1) * state.dailySize + 1;
    const end = Math.min(d * state.dailySize, state.words.length);
    html += '<option value="' + d + '" ' + (d === state.dayIndex ? 'selected' : '') + '>Day ' + d + '（第 ' + start + '-' + end + ' 词）</option>';
  }
  el.daySelect.innerHTML = html;
}

function populateChapterSelect() {
  const chapters = [];
  const seen = new Set();
  for (const w of state.words) {
    if (!seen.has(w.title)) {
      seen.add(w.title);
      chapters.push(w.title);
    }
  }
  let html = '<option value="ALL">全部章节（' + state.words.length + ' 词）</option>';
  for (const ch of chapters) {
    const count = state.words.filter((w) => w.title === ch).length;
    html += '<option value="' + escapeHtml(ch) + '">' + escapeHtml(ch) + '（' + count + ' 词）</option>';
  }
  el.chapterSelect.innerHTML = html;
}

function renderMemoryMetaHtml(word) {
  const rec = getRecord(word);
  if (!rec) return '';
  const stage = rec.stage || 0;
  const today = todayStr();

  let dots = '<span class="stage-dots" title="艾宾浩斯记忆阶段 ' + stage + '/6">';
  for (let i = 1; i <= 6; i++) {
    const cls = i <= stage ? (rec.status === 'fuzzy' ? 'stage-dot fuzzy-fill' : 'stage-dot filled') : 'stage-dot';
    dots += '<span class="' + cls + '"></span>';
  }
  dots += '</span>';

  let tags = '';
  if ((rec.lapses || 0) >= 3) tags += '<span class="mem-tag mem-tag-stubborn">顽固词</span>';
  if (stage >= 6) {
    tags += '<span class="mem-tag mem-tag-mastered">长期掌握</span>';
  } else if (rec.nextReview) {
    const d = diffDays(today, rec.nextReview);
    if (d < 0) tags += '<span class="mem-tag mem-tag-due">超期 ' + Math.abs(d) + ' 天</span>';
    else if (d === 0) tags += '<span class="mem-tag mem-tag-due">今日到期</span>';
    else if (d === 1) tags += '<span class="mem-tag mem-tag-next">明天复习</span>';
    else tags += '<span class="mem-tag mem-tag-next">' + d + '天后复习</span>';
  }
  return '<div class="memory-meta">' + dots + tags + '</div>';
}

function getKnownNextHint(word) {
  const rec = getRecord(word);
  const curStage = rec ? rec.stage || 0 : 0;
  const nextStage = Math.min(6, curStage + 1);
  const days = EBBINGHAUS_INTERVALS[nextStage - 1];
  return nextStage >= 6 ? days + '天·长期掌握' : days + '天后复习';
}

function updateStatsUI() {
  let known = 0, mastered = 0;
  for (const key of Object.keys(state.statuses)) {
    const rec = state.statuses[key];
    if (!rec) continue;
    if (rec.status === 'known') known++;
    if ((rec.stage || 0) >= 6) mastered++;
  }
  el.statKnown.textContent = known;
  el.statMastered.textContent = mastered;
  el.todayStudiedCount.textContent = state.checkins[todayStr()] || 0;
  el.streakDays.textContent = calculateStreak();
  renderWeekDots();

  const forecast = getForecastCounts();
  el.fcTodayCount.textContent = forecast.cToday;
  el.fcTomorrowCount.textContent = forecast.cTomorrow;
  el.fcDayAfterCount.textContent = forecast.cDayAfter;

  if (forecast.cToday > 0) {
    el.dueBadge.textContent = forecast.cToday > 99 ? '99+' : String(forecast.cToday);
    el.dueBadge.classList.remove('clear');
  } else {
    el.dueBadge.textContent = '✓';
    el.dueBadge.classList.add('clear');
  }

  const base = getBaseGroupWords();
  let gKnown = 0, gFuzzy = 0, gUnknown = 0, gUnlearned = 0;
  for (const w of base) {
    const st = getWordStatus(w.word);
    if (st === 'known') gKnown++;
    else if (st === 'fuzzy') gFuzzy++;
    else if (st === 'unknown') gUnknown++;
    else gUnlearned++;
  }
  el.cntAll.textContent = base.length;
  el.cntUnlearned.textContent = gUnlearned;
  el.cntUnknown.textContent = gUnknown;
  el.cntFuzzy.textContent = gFuzzy;
  el.cntKnown.textContent = gKnown;

  if (state.viewMode === 'flashcard') {
    const sprintPct = Math.min(100, Math.round((state.sprintDone / SPRINT_SIZE) * 100));
    el.groupProgressFill.style.width = sprintPct + '%';
    const dayLabel = state.scope === 'daily' ? 'Day ' + state.dayIndex + ' · ' : state.scope === 'review' ? '今日复习 · ' : '';
    el.groupProgressText.textContent = dayLabel + '本关 ' + state.sprintDone + '/' + SPRINT_SIZE + ' 词';
  } else if (state.scope === 'review') {
    el.groupProgressFill.style.width = forecast.cToday === 0 ? '100%' : '0%';
    el.groupProgressText.textContent = forecast.cToday === 0 ? '今日复习已清零' : '剩余待复习 ' + base.length + ' 词';
  } else {
    const pct = base.length > 0 ? Math.round((gKnown / base.length) * 100) : 0;
    el.groupProgressFill.style.width = pct + '%';
    el.groupProgressText.textContent = '本组掌握 ' + gKnown + '/' + base.length + '（' + pct + '%）';
  }
}

function renderExamplesHtml(word) {
  const list = state.examples[word];
  if (Array.isArray(list) && list.length > 0) {
    return list
      .map(
        (ex) =>
          '<div class="example-item">' +
          '<div class="example-en">' + formatSentence(ex.en, word, state.clozeMode) + '</div>' +
          (ex.zh ? '<div class="example-zh">' + escapeHtml(ex.zh) + '</div>' : '') +
          '</div>'
      )
      .join('');
  }
  return '<div class="example-empty"><span>暂无例句</span></div>';
}

function renderListView(items) {
  if (items.length === 0) {
    const msg =
      state.scope === 'review'
        ? '今日到期复习已全部清零！切到「每日40」学新词吧。'
        : '当前筛选条件下没有单词，点右上角「筛选」调整条件。';
    el.listView.innerHTML = '<div class="empty-state">' + msg + '</div>';
    return;
  }
  const displayItems = items.slice(0, 200);
  const extraNotice =
    items.length > 200
      ? '<div class="empty-state">当前共 ' + items.length + ' 词，为保持手机流畅仅展示前 200 词；建议使用「每日40」或选择具体章节。</div>'
      : '';

  const html = displayItems
    .map((item) => {
      const st = getWordStatus(item.word);
      const note = state.notes[item.word] || '';
      const maskedCls = state.hideMeaning ? 'masked' : '';
      const customOps = item.isCustom
        ? '<span class="custom-word-ops"><button type="button" class="tiny-op-btn" data-edit-word="' + escapeHtml(item.word) + '">编辑</button><button type="button" class="tiny-op-btn danger" data-del-word="' + escapeHtml(item.word) + '">删</button></span>'
        : '';
      return (
        '<article class="word-card ' + (st !== 'none' ? 'status-' + st : '') + '" data-word="' + escapeHtml(item.word) + '">' +
        '<div class="card-head">' +
        '<div>' +
        '<div class="word-title-group">' +
        '<span class="word-text">' + escapeHtml(item.word) + '</span>' +
        (item.phonetic ? '<span class="phonetic-text">' + escapeHtml(item.phonetic) + '</span>' : '') +
        '</div>' +
        renderMemoryMetaHtml(item.word) +
        '</div>' +
        '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' +
        '<span class="chapter-tag">' + escapeHtml(item.title) + '</span>' +
        customOps +
        '</div>' +
        '</div>' +
        '<div class="meaning-box ' + maskedCls + '" data-role="meaning">' +
        '<div class="meaning-zh">' + escapeHtml(item.meaning) + '</div>' +
        (item.enDef ? '<div class="meaning-en">' + escapeHtml(item.enDef) + '</div>' : '') +
        '</div>' +
        '<div class="examples-box">' + renderExamplesHtml(item.word) + '</div>' +
        '<div class="note-row">' +
        '<input type="text" class="note-input" data-note-word="' + escapeHtml(item.word) + '" value="' + escapeHtml(note) + '" placeholder="写一句自己的记忆联想（自动保存）" />' +
        '</div>' +
        '<div class="card-actions">' +
        '<button type="button" class="mark-btn mark-unknown ' + (st === 'unknown' ? 'active' : '') + '" data-mark="unknown" data-word="' + escapeHtml(item.word) + '">不认识</button>' +
        '<button type="button" class="mark-btn mark-fuzzy ' + (st === 'fuzzy' ? 'active' : '') + '" data-mark="fuzzy" data-word="' + escapeHtml(item.word) + '">模糊</button>' +
        '<button type="button" class="mark-btn mark-known ' + (st === 'known' ? 'active' : '') + '" data-mark="known" data-word="' + escapeHtml(item.word) + '">已掌握</button>' +
        '</div>' +
        '</article>'
      );
    })
    .join('');

  el.listView.innerHTML = html + extraNotice;
}

function renderFlashcardView(items) {
  el.fcSprintPill.textContent = '本关 ' + state.sprintDone + ' / ' + SPRINT_SIZE;
  if (items.length === 0) {
    el.fcChapter.textContent = '';
    el.fcCounter.textContent = '0 / 0';
    el.fcMemoryMeta.innerHTML = '';
    el.fcWord.textContent = state.scope === 'review' ? '今日复习已清零' : '本组已清空';
    el.fcPhonetic.textContent = state.scope === 'review' ? '太棒了！去「每日40」继续刷新词吧' : '切换下一天或调整筛选继续刷词';
    el.fcRevealArea.classList.add('hidden');
    el.fcBack.classList.add('hidden');
    return;
  }
  if (state.fcIndex >= items.length) state.fcIndex = 0;
  if (state.fcIndex < 0) state.fcIndex = items.length - 1;
  const item = items[state.fcIndex];
  const st = getWordStatus(item.word);

  el.fcChapter.textContent = item.title;
  el.fcCounter.textContent = (state.fcIndex + 1) + ' / ' + items.length;
  el.fcMemoryMeta.innerHTML = renderMemoryMetaHtml(item.word);
  el.fcWord.textContent = item.word;
  el.fcPhonetic.textContent = item.phonetic || '';
  el.fcMeaning.innerHTML =
    '<div class="meaning-zh">' + escapeHtml(item.meaning) + '</div>' +
    (item.enDef ? '<div class="meaning-en">' + escapeHtml(item.enDef) + '</div>' : '');
  el.fcExamples.innerHTML = renderExamplesHtml(item.word);
  el.fcNoteInput.value = state.notes[item.word] || '';
  el.fcNoteInput.dataset.word = item.word;

  el.hintUnknown.textContent = state.scope === 'review' ? '本轮重考' : '今天复习';
  el.hintFuzzy.textContent = '明天再看';
  el.hintKnown.textContent = getKnownNextHint(item.word);

  if (state.fcRevealed) {
    el.fcRevealArea.classList.add('hidden');
    el.fcBack.classList.remove('hidden');
  } else {
    el.fcRevealArea.classList.remove('hidden');
    el.fcBack.classList.add('hidden');
  }

  document.querySelectorAll('#flashcardView .mark-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mark === st);
  });
}

function render() {
  updateStatsUI();
  const items = getFilteredWords();
  if (state.viewMode === 'list') {
    el.listView.classList.remove('hidden');
    el.flashcardView.classList.add('hidden');
    renderListView(items);
  } else {
    el.listView.classList.add('hidden');
    el.flashcardView.classList.remove('hidden');
    renderFlashcardView(items);
  }
}

function persistStatuses() { localStorage.setItem(STORAGE_KEY_STATUS, JSON.stringify(state.statuses)); }
function persistNotes() { localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(state.notes)); }
function persistCheckins() { localStorage.setItem(STORAGE_KEY_CHECKIN, JSON.stringify(state.checkins)); }
function persistCustomWords() { localStorage.setItem(STORAGE_KEY_CUSTOM, JSON.stringify(state.customWords)); }

function mergeAllWords() {
  state.wordMap = new Map();
  const merged = [];
  for (const cw of state.customWords) {
    const obj = {
      word: cw.word,
      meaning: cw.meaning || '',
      title: CUSTOM_CHAPTER_TITLE,
      phonetic: cw.phonetic || '',
      enDef: cw.enDef || '',
      isCustom: true
    };
    if (Array.isArray(cw.examples) && cw.examples.length > 0) {
      state.examples[cw.word] = cw.examples;
    }
    state.wordMap.set(obj.word, obj);
    merged.push(obj);
  }
  for (const bw of state.baseWords) {
    if (!state.wordMap.has(bw.word)) {
      state.wordMap.set(bw.word, bw);
      merged.push(bw);
    }
  }
  state.words = merged;
  state.totalWords = merged.length;
  populateDaySelect();
  populateChapterSelect();
  const hasChapter = Array.from(el.chapterSelect.options).some((o) => o.value === state.chapter);
  if (hasChapter) {
    el.chapterSelect.value = state.chapter;
  } else {
    state.chapter = 'ALL';
    el.chapterSelect.value = 'ALL';
  }
}

function openAddWordModal(editWordStr = null) {
  state.editingWord = editWordStr;
  el.addModalTitle.textContent = editWordStr ? '编辑自录生词' : '录入自己的生词';
  el.addTabSwitch.classList.toggle('hidden', !!editWordStr);
  el.singleAddForm.classList.remove('hidden');
  el.batchAddForm.classList.add('hidden');
  el.addTabSwitch.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.addtab === 'single'));

  if (editWordStr) {
    const cw = state.customWords.find((c) => c.word === editWordStr);
    el.cwWord.value = cw?.word || editWordStr;
    el.cwMeaning.value = cw?.meaning || '';
    el.cwPhonetic.value = cw?.phonetic || '';
    el.cwEnDef.value = cw?.enDef || '';
    el.cwExEn.value = cw?.examples?.[0]?.en || '';
    el.cwExZh.value = cw?.examples?.[0]?.zh || '';
    el.cwNote.value = state.notes[editWordStr] || '';
    el.cwAddToReview.checked = false;
  } else {
    el.cwWord.value = '';
    el.cwMeaning.value = '';
    el.cwPhonetic.value = '';
    el.cwEnDef.value = '';
    el.cwExEn.value = '';
    el.cwExZh.value = '';
    el.cwNote.value = '';
    el.cwAddToReview.checked = true;
    el.cwBatchText.value = '';
  }
  el.cwSensePicker.classList.add('hidden');
  el.cwSensePicker.innerHTML = '';
  el.addWordOverlay.classList.remove('hidden');
}

function closeAddWordModal() {
  el.addWordOverlay.classList.add('hidden');
  el.cwSensePicker.classList.add('hidden');
  state.editingWord = null;
}

function detectWantedPos(meaningStr) {
  const m = String(meaningStr || '');
  const set = new Set();
  if (/\bn\./i.test(m)) set.add('noun');
  if (/\bv\.|\bvt\.|\bvi\./i.test(m)) set.add('verb');
  if (/\badj\./i.test(m)) set.add('adjective');
  if (/\badv\./i.test(m)) set.add('adverb');
  return set;
}

async function autoLookupWord() {
  const w = el.cwWord.value.trim();
  if (!w) { showToast('请先输入英文单词'); return; }
  el.cwLookupBtn.disabled = true;
  el.cwLookupBtn.textContent = '查询中...';
  el.cwSensePicker.classList.add('hidden');
  el.cwSensePicker.innerHTML = '';
  try {
    const res = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w));
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error('empty');

    let phonetic = '';
    const candidates = [];
    for (const entry of data) {
      if (!phonetic) {
        phonetic = entry.phonetic || (entry.phonetics || []).find((p) => p.text)?.text || '';
      }
      for (const m of entry.meanings || []) {
        const posFull = (m.partOfSpeech || '').toLowerCase();
        const posShort = posFull === 'noun' ? 'n.' : posFull === 'verb' ? 'v.' : posFull === 'adjective' ? 'adj.' : posFull === 'adverb' ? 'adv.' : posFull ? posFull + '.' : '';
        for (const d of m.definitions || []) {
          if (!d.definition) continue;
          candidates.push({
            posFull,
            posShort,
            enDef: posShort ? posShort + ' ' + d.definition : d.definition,
            example: d.example || ''
          });
        }
      }
    }
    if (candidates.length === 0) throw new Error('no defs');

    // Sort candidates: match user's Chinese POS hint first, then ones with examples
    const wantedPos = detectWantedPos(el.cwMeaning.value);
    candidates.sort((a, b) => {
      const aPos = wantedPos.has(a.posFull) ? 2 : 0;
      const bPos = wantedPos.has(b.posFull) ? 2 : 0;
      const aEx = a.example ? 1 : 0;
      const bEx = b.example ? 1 : 0;
      return (bPos + bEx) - (aPos + aEx);
    });

    if (phonetic && !el.cwPhonetic.value) el.cwPhonetic.value = phonetic;
    const top = candidates[0];
    el.cwEnDef.value = top.enDef;

    // 1. Try local cached bilingual example, then top sense example, then any sense example, then Tatoeba API
    const localEx = state.examples[w] || state.examples[w.toLowerCase()];
    const dictEx = top.example || (candidates.find((c) => c.example)?.example || '');
    if (dictEx) {
      el.cwExEn.value = dictEx;
      if (localEx?.[0]?.zh && !el.cwExZh.value) el.cwExZh.value = localEx[0].zh;
    } else if (localEx?.[0]?.en) {
      el.cwExEn.value = localEx[0].en;
      if (localEx[0].zh) el.cwExZh.value = localEx[0].zh;
    } else {
      try {
        const tRes = await fetch(
          'https://api.tatoeba.org/unstable/sentences?lang=eng&q=' + encodeURIComponent(w) + '&sort=relevance&limit=3'
        );
        if (tRes.ok) {
          const tData = await tRes.json();
          const sent = (tData?.data || []).find((s) => s && s.text);
          if (sent) {
            el.cwExEn.value = sent.text;
            const zh = (sent.translations || []).flat().find((t) => t && t.lang === 'cmn')?.text || '';
            if (zh) el.cwExZh.value = zh;
          }
        }
      } catch (_) {}
    }

    // Show interactive sense picker if multiple meanings exist so user never gets mismatched
    if (candidates.length > 1) {
      const shown = candidates.slice(0, 8);
      el.cwSensePicker.innerHTML =
        '<div class="sense-picker-title">该词有多个义项，点选与你中文意思匹配的一条（共 ' + shown.length + ' 条）：</div>' +
        shown.map((c, i) =>
          '<button type="button" class="sense-option ' + (i === 0 ? 'selected' : '') + '" data-sense-idx="' + i + '">' +
          escapeHtml(c.enDef) +
          (c.example ? '<span class="sense-option-ex">例: ' + escapeHtml(c.example) + '</span>' : '') +
          '</button>'
        ).join('');
      el.cwSensePicker._candidates = shown;
      el.cwSensePicker.classList.remove('hidden');
      showToast('查到多个义项，可点选最匹配的一条');
    } else {
      showToast('已自动补全音标、英英释义与例句');
    }
  } catch (_) {
    showToast('未查到该词或当前离线，可直接手动填写');
  } finally {
    el.cwLookupBtn.disabled = false;
    el.cwLookupBtn.textContent = '自动补全';
  }
}

function upsertCustomWord(item, addToReview) {
  const idx = state.customWords.findIndex((c) => c.word.toLowerCase() === item.word.toLowerCase());
  if (idx !== -1) state.customWords[idx] = item;
  else state.customWords.unshift(item);

  if (addToReview) {
    const today = todayStr();
    state.statuses[item.word] = {
      status: 'unknown',
      stage: 0,
      nextReview: today,
      lapses: 0,
      updatedAt: new Date().toISOString()
    };
    persistStatuses();
  }
}

function deleteCustomWord(wordStr) {
  if (!confirm('确定删除自录生词「' + wordStr + '」吗？')) return;
  state.customWords = state.customWords.filter((c) => c.word !== wordStr);
  persistCustomWords();
  mergeAllWords();
  rebuildReviewQueue();
  render();
  showToast('已删除自录生词');
}
function persistPrefs() {
  localStorage.setItem(
    STORAGE_KEY_PREFS,
    JSON.stringify({
      scope: state.scope,
      dailySize: state.dailySize,
      dayIndex: state.dayIndex,
      chapter: state.chapter,
      reviewLimit: state.reviewLimit,
      viewMode: state.viewMode
    })
  );
}

function loadLocalData() {
  const savedSkin = localStorage.getItem(STORAGE_KEY_SKIN);
  applySkin(savedSkin || 'paper');
  const savedTheme = localStorage.getItem(STORAGE_KEY_THEME);
  applyTheme(savedTheme || 'light');

  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_STATUS) || '{}');
    const migrated = {};
    for (const [k, v] of Object.entries(raw)) {
      const norm = normalizeRecord(v);
      if (norm) migrated[k] = norm;
    }
    state.statuses = migrated;
  } catch (_) {}
  try { state.notes = JSON.parse(localStorage.getItem(STORAGE_KEY_NOTES) || '{}'); } catch (_) {}
  try { state.checkins = JSON.parse(localStorage.getItem(STORAGE_KEY_CHECKIN) || '{}'); } catch (_) {}
  try {
    const cws = JSON.parse(localStorage.getItem(STORAGE_KEY_CUSTOM) || '[]');
    if (Array.isArray(cws)) state.customWords = cws;
  } catch (_) {}
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || '{}');
    if (['review', 'daily', 'chapter'].includes(saved.scope)) state.scope = saved.scope;
    if ([20, 30, 40, 50].includes(saved.dailySize)) state.dailySize = saved.dailySize;
    if (Number.isInteger(saved.dayIndex) && saved.dayIndex >= 1) state.dayIndex = saved.dayIndex;
    if (typeof saved.chapter === 'string') state.chapter = saved.chapter;
    if ([0, 60, 80, 120].includes(saved.reviewLimit)) state.reviewLimit = saved.reviewLimit;
    if (saved.viewMode === 'list' || saved.viewMode === 'flashcard') state.viewMode = saved.viewMode;
    else state.viewMode = window.innerWidth <= 720 ? 'flashcard' : 'list';
  } catch (_) {}
}

function showSprintClear(isReviewCleared) {
  launchConfetti();
  const streak = calculateStreak();
  const todayCount = state.checkins[todayStr()] || 0;
  if (isReviewCleared) {
    el.sprintEmoji.textContent = '🏆';
    el.sprintTitle.textContent = '今日复习全部清零！';
    el.sprintDesc.textContent = '今日已刷 ' + todayCount + ' 词 · 连续打卡 ' + streak + ' 天';
    el.sprintContinueBtn.textContent = '去「每日40」刷新词 →';
    el.sprintContinueBtn.dataset.action = 'goto-daily';
  } else {
    el.sprintEmoji.textContent = '🎉';
    el.sprintTitle.textContent = '本关 10 词完成！';
    el.sprintDesc.textContent = '今日已累计刷 ' + todayCount + ' 词 · 连续打卡 ' + streak + ' 天，趁热再来 10 个？';
    el.sprintContinueBtn.textContent = '继续下一组 10 词 →';
    el.sprintContinueBtn.dataset.action = 'continue';
  }
  el.sprintOverlay.classList.remove('hidden');
}

function applyEbbinghausMark(word, mark, fromFlashcard = false) {
  const today = todayStr();
  const cur = getRecord(word) || { stage: 0, lapses: 0 };
  let nextRec;

  // Record daily checkin
  state.checkins[today] = (state.checkins[today] || 0) + 1;
  persistCheckins();

  if (mark === 'known') {
    const nextStage = Math.min(6, (cur.stage || 0) + 1);
    const days = EBBINGHAUS_INTERVALS[nextStage - 1];
    nextRec = {
      status: 'known',
      stage: nextStage,
      nextReview: addDays(today, days),
      lapses: cur.lapses || 0,
      updatedAt: new Date().toISOString()
    };
    state.combo++;
    if (state.combo > 0 && state.combo % 5 === 0) {
      showCombo(state.combo);
    } else {
      showToast(nextStage >= 6 ? '长期掌握 · 30天后复查' : '已掌握 · ' + days + ' 天后复习');
    }
  } else if (mark === 'fuzzy') {
    const nextStage = Math.max(1, (cur.stage || 1) - 1);
    nextRec = {
      status: 'fuzzy',
      stage: nextStage,
      nextReview: addDays(today, 1),
      lapses: (cur.lapses || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    state.combo = 0;
    showToast('已标模糊 · 明天再看');
  } else {
    nextRec = {
      status: 'unknown',
      stage: 0,
      nextReview: today,
      lapses: (cur.lapses || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    state.combo = 0;
    showToast(state.scope === 'review' ? '已放入本轮末尾重考' : '已加入今日复习');
  }

  state.statuses[word] = nextRec;
  persistStatuses();

  let reviewJustCleared = false;
  if (state.scope === 'review') {
    const idx = state.reviewQueue.indexOf(word);
    if (idx !== -1) state.reviewQueue.splice(idx, 1);
    if (mark === 'unknown') state.reviewQueue.push(word);
    state.fcRevealed = false;
    if (state.reviewQueue.length === 0) reviewJustCleared = true;
  }

  if (fromFlashcard) {
    state.sprintDone++;
    if (reviewJustCleared) {
      state.sprintDone = 0;
      render();
      showSprintClear(true);
      return;
    }
    if (state.sprintDone >= SPRINT_SIZE) {
      state.sprintDone = 0;
      render();
      showSprintClear(false);
      return;
    }
  }

  render();
}

function saveNote(word, noteText) {
  const clean = noteText.trim();
  if ((state.notes[word] || '') === clean) return;
  if (clean) state.notes[word] = clean;
  else delete state.notes[word];
  persistNotes();
  showToast('笔记已保存');
}

function applyScopeUI() {
  el.scopeMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.scope === state.scope));
  el.dailyControls.classList.toggle('hidden', state.scope !== 'daily');
  el.chapterControls.classList.toggle('hidden', state.scope !== 'chapter');
  el.reviewControls.classList.toggle('hidden', state.scope !== 'review');
  el.reviewBanner.classList.toggle('hidden', state.scope !== 'review');
}

function toggleDrawer(force) {
  state.drawerOpen = typeof force === 'boolean' ? force : !state.drawerOpen;
  el.filterDrawer.classList.toggle('hidden', !state.drawerOpen);
  el.drawerToggleBtn.classList.toggle('active', state.drawerOpen);
}

// Swipe gestures for flashcard (Right = known, Left = unknown)
function bindSwipeGestures() {
  let startX = 0, startY = 0, dx = 0, tracking = false, isHorizontal = null;
  const card = el.flashcardBox;

  card.addEventListener('touchstart', (e) => {
    if (e.target.closest('button, input, .cloze-blank')) return;
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    dx = 0;
    tracking = true;
    isHorizontal = null;
  }, { passive: true });

  card.addEventListener('touchmove', (e) => {
    if (!tracking || e.touches.length !== 1) return;
    const curX = e.touches[0].clientX - startX;
    const curY = e.touches[0].clientY - startY;
    if (isHorizontal === null) {
      if (Math.abs(curX) > 10 || Math.abs(curY) > 10) {
        isHorizontal = Math.abs(curX) > Math.abs(curY);
      }
      return;
    }
    if (!isHorizontal) return;
    dx = curX;
    card.classList.add('dragging');
    const rot = Math.max(-12, Math.min(12, dx * 0.045));
    card.style.transform = 'translateX(' + dx + 'px) rotate(' + rot + 'deg)';
    card.classList.toggle('swipe-right', dx > 42);
    card.classList.toggle('swipe-left', dx < -42);
  }, { passive: true });

  function resetCard() {
    card.classList.remove('dragging', 'swipe-right', 'swipe-left');
    card.style.transform = '';
    card.style.opacity = '';
  }

  card.addEventListener('touchend', () => {
    if (!tracking) return;
    tracking = false;
    if (!isHorizontal) {
      resetCard();
      return;
    }
    const items = getFilteredWords();
    const item = items[state.fcIndex];
    if (item && Math.abs(dx) > 85) {
      const mark = dx > 0 ? 'known' : 'unknown';
      const flyX = dx > 0 ? 360 : -360;
      card.classList.remove('dragging');
      card.style.transform = 'translateX(' + flyX + 'px) rotate(' + (dx > 0 ? 14 : -14) + 'deg)';
      card.style.opacity = '0';
      setTimeout(() => {
        resetCard();
        const wasReview = state.scope === 'review';
        applyEbbinghausMark(item.word, mark, true);
        if (!wasReview && state.fcIndex < items.length - 1) {
          state.fcIndex++;
          state.fcRevealed = false;
          render();
        }
      }, 170);
    } else {
      resetCard();
    }
  });
}

function bindEvents() {
  el.openAddWordBtn.addEventListener('click', () => openAddWordModal(null));
  el.closeAddWordBtn.addEventListener('click', closeAddWordModal);
  el.addWordOverlay.addEventListener('click', (e) => {
    if (e.target === el.addWordOverlay) closeAddWordModal();
  });

  el.addTabSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    const isSingle = btn.dataset.addtab === 'single';
    el.addTabSwitch.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    el.singleAddForm.classList.toggle('hidden', !isSingle);
    el.batchAddForm.classList.toggle('hidden', isSingle);
  });

  el.cwLookupBtn.addEventListener('click', autoLookupWord);

  el.cwSensePicker.addEventListener('click', (e) => {
    const opt = e.target.closest('.sense-option');
    if (!opt || !el.cwSensePicker._candidates) return;
    const idx = Number(opt.dataset.senseIdx);
    const chosen = el.cwSensePicker._candidates[idx];
    if (!chosen) return;
    el.cwEnDef.value = chosen.enDef;
    if (chosen.example) el.cwExEn.value = chosen.example;
    el.cwSensePicker.querySelectorAll('.sense-option').forEach((b) => b.classList.toggle('selected', b === opt));
    showToast('已切换为选中义项');
  });

  el.cwSaveBtn.addEventListener('click', () => {
    try {
      const word = el.cwWord.value.trim();
      const meaning = el.cwMeaning.value.trim();
      const enDef = el.cwEnDef.value.trim();
      if (!word) {
        showToast('请先填写英文单词');
        el.cwWord.focus();
        return;
      }
      if (!meaning && !enDef) {
        showToast('请填写中文释义，或先点「自动补全」获取英英释义');
        el.cwMeaning.focus();
        return;
      }
      const exEn = el.cwExEn.value.trim();
      const exZh = el.cwExZh.value.trim();
      const newItem = {
        word,
        meaning: meaning || '（见下方英英释义）',
        phonetic: el.cwPhonetic.value.trim(),
        enDef,
        examples: exEn ? [{ en: exEn, zh: exZh }] : []
      };
      if (state.editingWord && state.editingWord !== word) {
        state.customWords = state.customWords.filter((c) => c.word !== state.editingWord);
      }
      upsertCustomWord(newItem, el.cwAddToReview.checked);
      const note = el.cwNote.value.trim();
      if (note) {
        state.notes[word] = note;
        persistNotes();
      }
      persistCustomWords();
      mergeAllWords();
      rebuildReviewQueue();
      closeAddWordModal();
      render();
      showToast('已保存生词「' + word + '」');
    } catch (err) {
      showToast('保存出错：' + (err && err.message ? err.message : '请重试'));
    }
  });

  el.cwBatchSaveBtn.addEventListener('click', () => {
    const lines = el.cwBatchText.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      showToast('请先粘贴要录入的生词');
      return;
    }
    let added = 0;
    const addToReview = el.cwBatchAddToReview.checked;
    for (const line of lines) {
      const m = line.match(/^([a-zA-Z][a-zA-Z0-9\s'\-]*?)(?:\s*[-—–,，:\t]+\s*|\s{2,})(.+)$/);
      const word = m ? m[1].trim() : line.split(/\s+/)[0].trim();
      const meaning = m ? m[2].trim() : line.slice(word.length).trim() || '待补充释义';
      if (!word) continue;
      upsertCustomWord({ word, meaning, phonetic: '', enDef: '', examples: [] }, addToReview);
      added++;
    }
    persistCustomWords();
    mergeAllWords();
    rebuildReviewQueue();
    closeAddWordModal();
    render();
    showToast('已批量录入 ' + added + ' 个生词');
  });

  el.skinToggleBtn.addEventListener('click', () => {
    const idx = SKINS.findIndex((s) => s.id === state.skin);
    const next = SKINS[(idx + 1) % SKINS.length];
    applySkin(next.id);
    showToast('已切换皮肤：' + next.name);
  });

  el.themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  el.drawerToggleBtn.addEventListener('click', () => toggleDrawer());
  el.streakPill.addEventListener('click', () => toggleDrawer());

  el.sprintContinueBtn.addEventListener('click', () => {
    el.sprintOverlay.classList.add('hidden');
    if (el.sprintContinueBtn.dataset.action === 'goto-daily') {
      state.scope = 'daily';
      state.fcIndex = 0;
      state.fcRevealed = false;
      applyScopeUI();
      persistPrefs();
      render();
    }
  });

  el.scopeMode.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.scope = btn.dataset.scope;
    state.fcIndex = 0;
    state.fcRevealed = false;
    if (state.scope === 'review') rebuildReviewQueue();
    applyScopeUI();
    persistPrefs();
    render();
  });

  el.viewMode.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.viewMode = btn.dataset.view;
    state.fcIndex = 0;
    state.fcRevealed = false;
    el.viewMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    persistPrefs();
    render();
  });

  el.dailySizeSelect.addEventListener('change', () => {
    state.dailySize = Number(el.dailySizeSelect.value);
    state.dayIndex = 1;
    state.fcIndex = 0;
    populateDaySelect();
    persistPrefs();
    render();
  });

  el.daySelect.addEventListener('change', () => {
    state.dayIndex = Number(el.daySelect.value);
    state.fcIndex = 0;
    state.fcRevealed = false;
    persistPrefs();
    render();
  });

  el.prevDayBtn.addEventListener('click', () => {
    if (state.dayIndex > 1) {
      state.dayIndex--;
      el.daySelect.value = String(state.dayIndex);
      state.fcIndex = 0;
      state.fcRevealed = false;
      persistPrefs();
      render();
    }
  });

  el.nextDayBtn.addEventListener('click', () => {
    const maxDay = Math.ceil(state.words.length / state.dailySize);
    if (state.dayIndex < maxDay) {
      state.dayIndex++;
      el.daySelect.value = String(state.dayIndex);
      state.fcIndex = 0;
      state.fcRevealed = false;
      persistPrefs();
      render();
    }
  });

  el.chapterSelect.addEventListener('change', () => {
    state.chapter = el.chapterSelect.value;
    state.fcIndex = 0;
    state.fcRevealed = false;
    persistPrefs();
    render();
  });

  el.reviewLimitSelect.addEventListener('change', () => {
    state.reviewLimit = Number(el.reviewLimitSelect.value);
    rebuildReviewQueue();
    state.fcIndex = 0;
    state.fcRevealed = false;
    persistPrefs();
    render();
  });

  el.searchInput.addEventListener('input', () => {
    state.search = el.searchInput.value;
    state.fcIndex = 0;
    render();
  });

  el.statusFilter.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    state.statusFilter = pill.dataset.status;
    state.fcIndex = 0;
    state.fcRevealed = false;
    el.statusFilter.querySelectorAll('.pill').forEach((p) => p.classList.toggle('active', p === pill));
    render();
  });

  el.hideMeaningToggle.addEventListener('change', () => {
    state.hideMeaning = el.hideMeaningToggle.checked;
    render();
  });

  el.clozeToggle.addEventListener('change', () => {
    state.clozeMode = el.clozeToggle.checked;
    render();
  });

  el.exportBtn.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      statuses: state.statuses,
      notes: state.notes,
      checkins: state.checkins,
      customWords: state.customWords
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ielts-vocab-backup-' + todayStr() + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出备份');
  });

  el.importBtn.addEventListener('click', () => el.importFile.click());
  el.importFile.addEventListener('change', async () => {
    const file = el.importFile.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.statuses && typeof parsed.statuses === 'object') {
        for (const [k, v] of Object.entries(parsed.statuses)) {
          const norm = normalizeRecord(v);
          if (norm) state.statuses[k] = norm;
        }
        persistStatuses();
      }
      if (parsed.notes && typeof parsed.notes === 'object') {
        state.notes = { ...state.notes, ...parsed.notes };
        persistNotes();
      }
      if (parsed.checkins && typeof parsed.checkins === 'object') {
        state.checkins = { ...state.checkins, ...parsed.checkins };
        persistCheckins();
      }
      if (Array.isArray(parsed.customWords)) {
        for (const cw of parsed.customWords) {
          if (cw && cw.word) upsertCustomWord(cw, false);
        }
        persistCustomWords();
        mergeAllWords();
      }
      rebuildReviewQueue();
      render();
      showToast('备份导入成功！');
    } catch (_) {
      showToast('导入失败：文件格式不正确');
    } finally {
      el.importFile.value = '';
    }
  });

  el.listView.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-word]');
    if (editBtn) {
      openAddWordModal(editBtn.dataset.editWord);
      return;
    }
    const delBtn = e.target.closest('[data-del-word]');
    if (delBtn) {
      deleteCustomWord(delBtn.dataset.delWord);
      return;
    }
    const markBtn = e.target.closest('.mark-btn');
    if (markBtn) {
      applyEbbinghausMark(markBtn.dataset.word, markBtn.dataset.mark, false);
      return;
    }
    const meaningBox = e.target.closest('[data-role="meaning"]');
    if (meaningBox && meaningBox.classList.contains('masked')) {
      meaningBox.classList.toggle('revealed');
      return;
    }
    const cloze = e.target.closest('.cloze-blank');
    if (cloze) {
      cloze.classList.toggle('shown');
      cloze.textContent = cloze.classList.contains('shown') ? cloze.dataset.answer : '______';
    }
  });

  el.listView.addEventListener('blur', (e) => {
    if (e.target.matches('.note-input[data-note-word]')) saveNote(e.target.dataset.noteWord, e.target.value);
  }, true);

  el.listView.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.note-input[data-note-word]')) e.target.blur();
  });

  el.fcRevealBtn.addEventListener('click', () => { state.fcRevealed = true; render(); });
  el.fcWordWrap.addEventListener('click', () => { state.fcRevealed = !state.fcRevealed; render(); });
  el.fcPrevBtn.addEventListener('click', () => { state.fcIndex--; state.fcRevealed = false; render(); });
  el.fcNextBtn.addEventListener('click', () => { state.fcIndex++; state.fcRevealed = false; render(); });

  document.querySelectorAll('#flashcardView .mark-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const items = getFilteredWords();
      const item = items[state.fcIndex];
      if (!item) return;
      const wasReview = state.scope === 'review';
      applyEbbinghausMark(item.word, btn.dataset.mark, true);
      if (!wasReview && state.fcIndex < items.length - 1) {
        state.fcIndex++;
        state.fcRevealed = false;
        render();
      }
    });
  });

  el.fcExamples.addEventListener('click', (e) => {
    const cloze = e.target.closest('.cloze-blank');
    if (cloze) {
      cloze.classList.toggle('shown');
      cloze.textContent = cloze.classList.contains('shown') ? cloze.dataset.answer : '______';
    }
  });

  el.fcNoteInput.addEventListener('blur', () => {
    if (el.fcNoteInput.dataset.word) saveNote(el.fcNoteInput.dataset.word, el.fcNoteInput.value);
  });
  el.fcNoteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') el.fcNoteInput.blur();
  });

  document.addEventListener('keydown', (e) => {
    if (state.viewMode !== 'flashcard') return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    const items = getFilteredWords();
    if (items.length === 0) return;

    if (e.code === 'Space') {
      e.preventDefault();
      state.fcRevealed = !state.fcRevealed;
      render();
    } else if (e.key === 'ArrowRight') {
      state.fcIndex++;
      state.fcRevealed = false;
      render();
    } else if (e.key === 'ArrowLeft') {
      state.fcIndex--;
      state.fcRevealed = false;
      render();
    } else if (['1', '2', '3'].includes(e.key)) {
      const map = { '1': 'unknown', '2': 'fuzzy', '3': 'known' };
      const item = items[state.fcIndex];
      if (item) {
        const wasReview = state.scope === 'review';
        applyEbbinghausMark(item.word, map[e.key], true);
        if (!wasReview && state.fcIndex < items.length - 1) {
          state.fcIndex++;
          state.fcRevealed = false;
          render();
        }
      }
    }
  });

  bindSwipeGestures();
}

async function init() {
  loadLocalData();
  bindEvents();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const res = await fetch('./data/vocab.json');
  const data = await res.json();
  const chapters = data.chapters || [];

  state.baseWords = (data.words || []).map((row, idx) => {
    const word = row[0];
    const exList = (row[4] || []).map((p) => ({ en: p[0], zh: p[1] || '' }));
    if (exList.length > 0) state.examples[word] = exList;
    return {
      id: idx + 1,
      word,
      meaning: row[1] || '',
      title: chapters[row[2]] || '未分类',
      phonetic: row[3] || '',
      enDef: row[5] || '',
      isCustom: false
    };
  });

  el.dailySizeSelect.value = String(state.dailySize);
  el.reviewLimitSelect.value = String(state.reviewLimit);
  mergeAllWords();

  rebuildReviewQueue();
  applyScopeUI();
  el.viewMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === state.viewMode));

  render();
}

init();
