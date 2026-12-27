const STORAGE_KEY_STATUS = 'ielts_vocab_statuses_v1';
const STORAGE_KEY_NOTES = 'ielts_vocab_notes_v1';
const STORAGE_KEY_PREFS = 'ielts_vocab_prefs_v1';

const state = {
  words: [],
  examples: {},
  statuses: {},
  notes: {},
  cachedExamples: 0,
  totalWords: 0,

  scope: 'daily',
  dailySize: 40,
  dayIndex: 1,
  chapter: 'ALL',
  statusFilter: 'all',
  search: '',
  viewMode: 'list',
  hideMeaning: false,
  clozeMode: false,

  fcIndex: 0,
  fcRevealed: false
};

const el = {
  statKnown: document.getElementById('statKnown'),
  statFuzzy: document.getElementById('statFuzzy'),
  statUnknown: document.getElementById('statUnknown'),
  statCached: document.getElementById('statCached'),
  statTotal: document.getElementById('statTotal'),

  scopeMode: document.getElementById('scopeMode'),
  dailyControls: document.getElementById('dailyControls'),
  chapterControls: document.getElementById('chapterControls'),
  dailySizeSelect: document.getElementById('dailySizeSelect'),
  daySelect: document.getElementById('daySelect'),
  prevDayBtn: document.getElementById('prevDayBtn'),
  nextDayBtn: document.getElementById('nextDayBtn'),
  chapterSelect: document.getElementById('chapterSelect'),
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
  fcWord: document.getElementById('fcWord'),
  fcPhonetic: document.getElementById('fcPhonetic'),
  fcRevealArea: document.getElementById('fcRevealArea'),
  fcRevealBtn: document.getElementById('fcRevealBtn'),
  fcBack: document.getElementById('fcBack'),
  fcMeaning: document.getElementById('fcMeaning'),
  fcExamples: document.getElementById('fcExamples'),
  fcNoteInput: document.getElementById('fcNoteInput'),
  fcPrevBtn: document.getElementById('fcPrevBtn'),
  fcNextBtn: document.getElementById('fcNextBtn'),
  toast: document.getElementById('toast')
};

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.toast.classList.add('hidden'), 2400);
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

function getWordStatus(word) {
  return state.statuses[word]?.status || 'none';
}

function getBaseGroupWords() {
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

function updateStatsUI() {
  let known = 0, fuzzy = 0, unknown = 0;
  for (const key of Object.keys(state.statuses)) {
    const st = state.statuses[key]?.status;
    if (st === 'known') known++;
    else if (st === 'fuzzy') fuzzy++;
    else if (st === 'unknown') unknown++;
  }
  el.statKnown.textContent = known;
  el.statFuzzy.textContent = fuzzy;
  el.statUnknown.textContent = unknown;
  el.statCached.textContent = state.cachedExamples;
  el.statTotal.textContent = state.totalWords;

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

  const pct = base.length > 0 ? Math.round((gKnown / base.length) * 100) : 0;
  el.groupProgressFill.style.width = pct + '%';
  el.groupProgressText.textContent = '本组已掌握 ' + gKnown + ' / ' + base.length + '（' + pct + '%）';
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
    el.listView.innerHTML = '<div class="empty-state">当前筛选条件下没有单词，试试切换筛选状态或清空搜索框。</div>';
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
        '<div class="word-title-group">' +
        '<span class="word-text">' + escapeHtml(item.word) + '</span>' +
        (item.phonetic ? '<span class="phonetic-text">' + escapeHtml(item.phonetic) + '</span>' : '') +
        '</div>' +
        '<span class="chapter-tag">' + escapeHtml(item.title) + '</span>' +
        '</div>' +
        '<div class="meaning-box ' + maskedCls + '" data-role="meaning">' + escapeHtml(item.meaning) + '</div>' +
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
    el.fcWord.textContent = '本组已清空';
    el.fcPhonetic.textContent = '切换筛选条件或进入下一天继续背词吧';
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
  el.fcWord.textContent = item.word;
  el.fcPhonetic.textContent = item.phonetic || '';
  el.fcMeaning.textContent = item.meaning;
  el.fcExamples.innerHTML = renderExamplesHtml(item.word);
  el.fcNoteInput.value = state.notes[item.word] || '';
  el.fcNoteInput.dataset.word = item.word;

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
      viewMode: state.viewMode
    })
  );
}

function loadLocalData() {
  try {
    state.statuses = JSON.parse(localStorage.getItem(STORAGE_KEY_STATUS) || '{}');
  } catch (_) {}
  try {
    state.notes = JSON.parse(localStorage.getItem(STORAGE_KEY_NOTES) || '{}');
  } catch (_) {}
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || '{}');
    if (saved.scope === 'daily' || saved.scope === 'chapter') state.scope = saved.scope;
    if ([20, 30, 40, 50].includes(saved.dailySize)) state.dailySize = saved.dailySize;
    if (Number.isInteger(saved.dayIndex) && saved.dayIndex >= 1) state.dayIndex = saved.dayIndex;
    if (typeof saved.chapter === 'string') state.chapter = saved.chapter;
    if (saved.viewMode === 'list' || saved.viewMode === 'flashcard') state.viewMode = saved.viewMode;
  } catch (_) {}
}

function setWordStatus(word, mark) {
  const current = getWordStatus(word);
  const next = current === mark ? 'none' : mark;
  if (next === 'none') delete state.statuses[word];
  else state.statuses[word] = { status: next, updatedAt: new Date().toISOString() };
  persistStatuses();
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

function bindEvents() {
  el.scopeMode.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.scope = btn.dataset.scope;
    state.fcIndex = 0;
    state.fcRevealed = false;
    el.scopeMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    el.dailyControls.classList.toggle('hidden', state.scope !== 'daily');
    el.chapterControls.classList.toggle('hidden', state.scope !== 'chapter');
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
    a.download = 'ielts-vocab-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出进度与笔记备份');
  });

  el.importBtn.addEventListener('click', () => el.importFile.click());
  el.importFile.addEventListener('change', async () => {
    const file = el.importFile.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.statuses && typeof parsed.statuses === 'object') {
        state.statuses = { ...state.statuses, ...parsed.statuses };
        persistStatuses();
      }
      if (parsed.notes && typeof parsed.notes === 'object') {
        state.notes = { ...state.notes, ...parsed.notes };
        persistNotes();
      }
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
      setWordStatus(markBtn.dataset.word, markBtn.dataset.mark);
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
      setWordStatus(item.word, btn.dataset.mark);
      if (state.fcIndex < items.length - 1) {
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
        setWordStatus(item.word, map[e.key]);
        if (state.fcIndex < items.length - 1) {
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
  let cachedCount = 0;

  state.words = (data.words || []).map((row, idx) => {
    const word = row[0];
    const exList = (row[4] || []).map((p) => ({ en: p[0], zh: p[1] || '' }));
    if (exList.length > 0) {
      state.examples[word] = exList;
      cachedCount++;
    }
    return {
      id: idx + 1,
      word,
      meaning: row[1] || '',
      title: chapters[row[2]] || '未分类',
      phonetic: row[3] || ''
    };
  });
  state.cachedExamples = cachedCount;
  state.totalWords = state.words.length;

  el.dailySizeSelect.value = String(state.dailySize);
  populateDaySelect();
  populateChapterSelect();
  el.chapterSelect.value = state.chapter;

  el.scopeMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.scope === state.scope));
  el.dailyControls.classList.toggle('hidden', state.scope !== 'daily');
  el.chapterControls.classList.toggle('hidden', state.scope !== 'chapter');
  el.viewMode.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === state.viewMode));

  render();
}

init();
