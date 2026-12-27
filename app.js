const STORAGE_KEY_STATUS = 'ielts_vocab_statuses_v1';
const STORAGE_KEY_NOTES = 'ielts_vocab_notes_v1';
const STORAGE_KEY_PREFS = 'ielts_vocab_prefs_v1';

// Ebbinghaus intervals in days for stages 1..6
const EBBINGHAUS_INTERVALS = [1, 2, 4, 7, 15, 30];

const state = {
  words: [],
  wordMap: new Map(),
  examples: {},
  statuses: {},
  notes: {},
  totalWords: 0,

  scope: 'daily', // 'review' | 'daily' | 'chapter'
  dailySize: 40,
  dayIndex: 1,
  chapter: 'ALL',
  reviewLimit: 0,
  statusFilter: 'all',
  search: '',
  viewMode: 'list',
  hideMeaning: false,
  clozeMode: false,

  // Session review queue (word strings) so 'unknown' can re-queue to end cleanly
  reviewQueue: [],
  fcIndex: 0,
  fcRevealed: false
};

const el = {
  statKnown: document.getElementById('statKnown'),
  statFuzzy: document.getElementById('statFuzzy'),
  statUnknown: document.getElementById('statUnknown'),
  statMastered: document.getElementById('statMastered'),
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
  fcChapter: document.getElementById('fcChapter'),
  fcCounter: document.getElementById('fcCounter'),
  fcMemoryMeta: document.getElementById('fcMemoryMeta'),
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
  toast: document.getElementById('toast')
};

// Local date helpers (YYYY-MM-DD in user's local timezone)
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
  showToast._timer = setTimeout(() => el.toast.classList.add('hidden'), 2200);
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

// Migrate old records without Ebbinghaus fields
function normalizeRecord(rec) {
  if (!rec || !rec.status) return null;
  if (typeof rec.stage === 'number' && typeof rec.nextReview === 'string') {
    return rec;
  }
  const baseDate = rec.updatedAt ? rec.updatedAt.slice(0, 10) : todayStr();
  if (rec.status === 'known') {
    return { status: 'known', stage: 1, nextReview: addDays(baseDate, 1), lapses: 0, updatedAt: rec.updatedAt || new Date().toISOString() };
  }
  if (rec.status === 'fuzzy') {
    return { status: 'fuzzy', stage: 1, nextReview: addDays(baseDate, 1), lapses: 1, updatedAt: rec.updatedAt || new Date().toISOString() };
  }
  return { status: 'unknown', stage: 0, nextReview: todayStr(), lapses: 1, updatedAt: rec.updatedAt || new Date().toISOString() };
}

function getRecord(word) {
  return state.statuses[word] || null;
}

function getWordStatus(word) {
  return state.statuses[word]?.status || 'none';
}

function getDueWordsSorted() {
  const today = todayStr();
  const due = [];
  for (const w of state.words) {
    const rec = state.statuses[w.word];
    if (!rec || !rec.nextReview) continue;
    if (rec.nextReview <= today) {
      due.push({ item: w, rec });
    }
  }
  due.sort((a, b) => {
    const aStubborn = (a.rec.lapses || 0) >= 3 || a.rec.status === 'unknown' ? 1 : 0;
    const bStubborn = (b.rec.lapses || 0) >= 3 || b.rec.status === 'unknown' ? 1 : 0;
    if (aStubborn !== bStubborn) return bStubborn - aStubborn;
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
  if ((rec.lapses || 0) >= 3) {
    tags += '<span class="mem-tag mem-tag-stubborn">顽固词</span>';
  }
  if (stage >= 6) {
    tags += '<span class="mem-tag mem-tag-mastered">长期掌握</span>';
  } else if (rec.nextReview) {
    const d = diffDays(today, rec.nextReview);
    if (d < 0) {
      tags += '<span class="mem-tag mem-tag-due">超期 ' + Math.abs(d) + ' 天</span>';
    } else if (d === 0) {
      tags += '<span class="mem-tag mem-tag-due">今日到期</span>';
    } else if (d === 1) {
      tags += '<span class="mem-tag mem-tag-next">明天复习</span>';
    } else {
      tags += '<span class="mem-tag mem-tag-next">' + d + '天后复习</span>';
    }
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
  let known = 0, fuzzy = 0, unknown = 0, mastered = 0;
  for (const key of Object.keys(state.statuses)) {
    const rec = state.statuses[key];
    if (!rec) continue;
    if (rec.status === 'known') known++;
    else if (rec.status === 'fuzzy') fuzzy++;
    else if (rec.status === 'unknown') unknown++;
    if ((rec.stage || 0) >= 6) mastered++;
  }
  el.statKnown.textContent = known;
  el.statFuzzy.textContent = fuzzy;
  el.statUnknown.textContent = unknown;
  el.statMastered.textContent = mastered;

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

  if (state.scope === 'review') {
    el.groupProgressFill.style.width = forecast.cToday === 0 ? '100%' : '0%';
    el.groupProgressText.textContent = forecast.cToday === 0 ? '今日复习已全部清零' : '今日剩余待复习 ' + base.length + ' 词';
  } else {
    const pct = base.length > 0 ? Math.round((gKnown / base.length) * 100) : 0;
    el.groupProgressFill.style.width = pct + '%';
    el.groupProgressText.textContent = '本组已掌握 ' + gKnown + ' / ' + base.length + '（' + pct + '%）';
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
        ? '今日到期复习已全部清零！去「每日计划」学新词吧。'
        : '当前筛选条件下没有单词，试试切换筛选状态或清空搜索框。';
    el.listView.innerHTML = '<div class="empty-state">' + msg + '</div>';
    return;
  }
  const displayItems = items.slice(0, 200);
  const extraNotice =
    items.length > 200
      ? '<div class="empty-state">当前共 ' + items.length + ' 词，为保持手机流畅仅展示前 200 词；建议使用「每日计划」或选择具体章节。</div>'
      : '';

  const html = displayItems
    .map((item) => {
      const st = getWordStatus(item.word);
      const note = state.notes[item.word] || '';
      const maskedCls = state.hideMeaning ? 'masked' : '';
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
        '<span class="chapter-tag">' + escapeHtml(item.title) + '</span>' +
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
  if (items.length === 0) {
    el.fcChapter.textContent = '';
    el.fcCounter.textContent = '0 / 0';
    el.fcMemoryMeta.innerHTML = '';
    el.fcWord.textContent = state.scope === 'review' ? '今日复习已清零' : '本组已清空';
    el.fcPhonetic.textContent = state.scope === 'review' ? '棒！可以切到「每日计划」继续背新词了' : '切换筛选条件或进入下一天继续背词吧';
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

function persistStatuses() {
  localStorage.setItem(STORAGE_KEY_STATUS, JSON.stringify(state.statuses));
}

function persistNotes() {
  localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(state.notes));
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
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_STATUS) || '{}');
    const migrated = {};
    for (const [k, v] of Object.entries(raw)) {
      const norm = normalizeRecord(v);
      if (norm) migrated[k] = norm;
    }
    state.statuses = migrated;
  } catch (_) {}
  try {
    state.notes = JSON.parse(localStorage.getItem(STORAGE_KEY_NOTES) || '{}');
  } catch (_) {}
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || '{}');
    if (['review', 'daily', 'chapter'].includes(saved.scope)) state.scope = saved.scope;
    if ([20, 30, 40, 50].includes(saved.dailySize)) state.dailySize = saved.dailySize;
    if (Number.isInteger(saved.dayIndex) && saved.dayIndex >= 1) state.dayIndex = saved.dayIndex;
    if (typeof saved.chapter === 'string') state.chapter = saved.chapter;
    if ([0, 60, 80, 120].includes(saved.reviewLimit)) state.reviewLimit = saved.reviewLimit;
    if (saved.viewMode === 'list' || saved.viewMode === 'flashcard') state.viewMode = saved.viewMode;
  } catch (_) {}
}

function applyEbbinghausMark(word, mark) {
  const today = todayStr();
  const cur = getRecord(word) || { stage: 0, lapses: 0 };
  let nextRec;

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
    showToast(nextStage >= 6 ? '已进入长期掌握（30天后复查）' : '已掌握 · ' + days + ' 天后复习');
  } else if (mark === 'fuzzy') {
    const nextStage = Math.max(1, (cur.stage || 1) - 1);
    nextRec = {
      status: 'fuzzy',
      stage: nextStage,
      nextReview: addDays(today, 1),
      lapses: (cur.lapses || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    showToast('已标模糊 · 明天再次复习');
  } else {
    nextRec = {
      status: 'unknown',
      stage: 0,
      nextReview: today,
      lapses: (cur.lapses || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    showToast(state.scope === 'review' ? '已放入本轮末尾重考' : '已加入今日复习队列');
  }

  state.statuses[word] = nextRec;
  persistStatuses();

  // Update review queue dynamically
  if (state.scope === 'review') {
    const idx = state.reviewQueue.indexOf(word);
    if (idx !== -1) state.reviewQueue.splice(idx, 1);
    if (mark === 'unknown') {
      state.reviewQueue.push(word);
    }
    state.fcRevealed = false;
  }

  render();
}

function saveNote(word, noteText) {
  const clean = noteText.trim();
  if ((state.notes[word] || '') === clean) return;
  if (clean) state.notes[word] = clean;
  else delete state.notes[word];
  persistNotes();
  showToast('记忆笔记已保存');
}

function applyScopeUI() {
  el.scopeMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.scope === state.scope));
  el.dailyControls.classList.toggle('hidden', state.scope !== 'daily');
  el.chapterControls.classList.toggle('hidden', state.scope !== 'chapter');
  el.reviewControls.classList.toggle('hidden', state.scope !== 'review');
  el.reviewBanner.classList.toggle('hidden', state.scope !== 'review');
}

function bindEvents() {
  el.scopeMode.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.scope = btn.dataset.scope;
    state.fcIndex = 0;
    state.fcRevealed = false;
    if (state.scope === 'review') {
      rebuildReviewQueue();
    }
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

  // Export & Import JSON backup
  el.exportBtn.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      statuses: state.statuses,
      notes: state.notes
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ielts-vocab-backup-' + todayStr() + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出进度与艾宾浩斯排期备份');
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
    const markBtn = e.target.closest('.mark-btn');
    if (markBtn) {
      applyEbbinghausMark(markBtn.dataset.word, markBtn.dataset.mark);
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

  el.listView.addEventListener(
    'blur',
    (e) => {
      if (e.target.matches('.note-input[data-note-word]')) {
        saveNote(e.target.dataset.noteWord, e.target.value);
      }
    },
    true
  );

  el.listView.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.note-input[data-note-word]')) {
      e.target.blur();
    }
  });

  el.fcRevealBtn.addEventListener('click', () => {
    state.fcRevealed = true;
    render();
  });

  el.fcPrevBtn.addEventListener('click', () => {
    state.fcIndex--;
    state.fcRevealed = false;
    render();
  });

  el.fcNextBtn.addEventListener('click', () => {
    state.fcIndex++;
    state.fcRevealed = false;
    render();
  });

  document.querySelectorAll('#flashcardView .mark-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const items = getFilteredWords();
      const item = items[state.fcIndex];
      if (!item) return;
      const wasReview = state.scope === 'review';
      applyEbbinghausMark(item.word, btn.dataset.mark);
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
        applyEbbinghausMark(item.word, map[e.key]);
        if (!wasReview && state.fcIndex < items.length - 1) {
          state.fcIndex++;
          state.fcRevealed = false;
          render();
        }
      }
    }
  });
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

  state.words = (data.words || []).map((row, idx) => {
    const word = row[0];
    const exList = (row[4] || []).map((p) => ({ en: p[0], zh: p[1] || '' }));
    if (exList.length > 0) state.examples[word] = exList;
    const obj = {
      id: idx + 1,
      word,
      meaning: row[1] || '',
      title: chapters[row[2]] || '未分类',
      phonetic: row[3] || '',
      enDef: row[5] || ''
    };
    state.wordMap.set(word, obj);
    return obj;
  });
  state.totalWords = state.words.length;

  el.dailySizeSelect.value = String(state.dailySize);
  el.reviewLimitSelect.value = String(state.reviewLimit);
  populateDaySelect();
  populateChapterSelect();
  el.chapterSelect.value = state.chapter;

  rebuildReviewQueue();
  applyScopeUI();
  el.viewMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === state.viewMode));

  render();
}

init();
