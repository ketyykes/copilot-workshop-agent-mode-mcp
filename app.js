'use strict';

/**
 * 單筆待辦事項的資料結構
 * @typedef {{ id: string, text: string, completed: boolean }} Todo
 */

/** @typedef {'all' | 'active' | 'completed'} FilterType 篩選條件 */
/** @typedef {'light' | 'dark'} Theme 主題 */

// ==========================================================
// 常數與 DOM 元素
// ==========================================================

/** @type {string} localStorage 中存放待辦清單的鍵名 */
const STORAGE_KEY = 'todo-app.todos';

/** @type {string} localStorage 中存放「使用者手動選擇的主題」的鍵名 */
const THEME_KEY = 'todo-app.theme';

/** @type {string} localStorage 中存放「目前篩選條件」的鍵名 */
const FILTER_KEY = 'todo-app.filter';

/** @type {Record<FilterType, string>} 各篩選條件下清單為空時的提示文字 */
const EMPTY_MESSAGES = {
  all: '還沒有任何待辦事項，新增一個吧！',
  active: '目前沒有未完成的事項',
  completed: '目前沒有已完成的事項',
};

/** @type {Record<FilterType, string>} 篩選條件在畫面上的名稱 */
const FILTER_LABELS = {
  all: '全部',
  active: '未完成',
  completed: '已完成',
};

/** @type {Record<Theme, { icon: string, label: string, ariaLabel: string }>} 按鈕在各主題下的顯示內容（顯示的是「按下去會切換成什麼」） */
const THEME_TOGGLE_CONTENT = {
  light: { icon: '🌙', label: '深色模式', ariaLabel: '切換為深色模式' },
  dark: { icon: '☀️', label: '淺色模式', ariaLabel: '切換為淺色模式' },
};

/** @type {MediaQueryList} 作業系統的深色模式設定 */
const darkSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');

/** @type {HTMLButtonElement} */
const themeToggle = document.getElementById('theme-toggle');
/** @type {HTMLSpanElement} */
const themeToggleIcon = themeToggle.querySelector('.theme-toggle-icon');
/** @type {HTMLSpanElement} */
const themeToggleLabel = themeToggle.querySelector('.theme-toggle-label');
/** @type {NodeListOf<HTMLButtonElement>} */
const filterButtons = document.querySelectorAll('.filter-button');
/** @type {HTMLDivElement} */
const filterNotice = document.getElementById('filter-notice');
/** @type {HTMLSpanElement} */
const filterNoticeText = document.getElementById('filter-notice-text');
/** @type {HTMLButtonElement} */
const showAllButton = document.getElementById('show-all-button');
/** @type {HTMLButtonElement} */
const clearCompletedButton = document.getElementById('clear-completed-button');

/** @type {HTMLFormElement} */
const todoForm = document.getElementById('todo-form');
/** @type {HTMLInputElement} */
const todoInput = document.getElementById('todo-input');
/** @type {HTMLUListElement} */
const todoList = document.getElementById('todo-list');
/** @type {HTMLParagraphElement} */
const emptyState = document.getElementById('empty-state');
/** @type {HTMLSpanElement} */
const remainingCount = document.getElementById('remaining-count');

// ==========================================================
// 資料存取（localStorage）
// ==========================================================

/** @type {(value: unknown) => value is Todo} 檢查從 localStorage 讀出的資料是否為合法的待辦事項 */
const isValidTodo = (value) => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    typeof value.completed === 'boolean'
  );
};

/** @type {() => Todo[]} 從 localStorage 讀取待辦清單；沒有資料或格式錯誤時回傳空陣列 */
const loadTodos = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidTodo);
  } catch (error) {
    // JSON 解析失敗或瀏覽器禁止存取 localStorage 時，以空清單開始
    console.warn('讀取待辦清單失敗，改用空清單：', error);
    return [];
  }
};

/** @type {(items: Todo[]) => void} 把待辦清單寫回 localStorage */
const saveTodos = (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.warn('儲存待辦清單失敗：', error);
  }
};

/** @type {(value: unknown) => value is FilterType} 檢查是否為合法的篩選條件 */
const isFilterType = (value) => {
  return value === 'all' || value === 'active' || value === 'completed';
};

/** @type {() => FilterType} 讀取上次選擇的篩選條件；沒有資料或不是合法值時回退成「全部」 */
const loadFilter = () => {
  try {
    const stored = localStorage.getItem(FILTER_KEY);
    if (isFilterType(stored)) {
      return stored;
    }
    return 'all';
  } catch (error) {
    return 'all';
  }
};

/** @type {(filter: FilterType) => void} 記住目前的篩選條件 */
const saveFilter = (filter) => {
  try {
    localStorage.setItem(FILTER_KEY, filter);
  } catch (error) {
    console.warn('儲存篩選條件失敗：', error);
  }
};

// ==========================================================
// 狀態
// ==========================================================

/** @type {Todo[]} 目前的待辦清單 */
let todos = loadTodos();

/** @type {FilterType} 目前的篩選條件（重新整理後沿用上次的選擇） */
let currentFilter = loadFilter();

/** @type {string | null} 剛剛有項目因勾選狀態改變而被篩選隱藏時的說明文字；沒有則為 null */
let hiddenItemNotice = null;

/** @type {() => string} 產生不重複的 id（不依賴 crypto，離線開啟 file:// 也能用） */
const createId = () => {
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${timePart}-${randomPart}`;
};

// ==========================================================
// 畫面渲染
// ==========================================================

/** @type {(todo: Todo) => HTMLLIElement} 建立單筆待辦事項的 <li> 元素 */
const createTodoElement = (todo) => {
  const item = document.createElement('li');
  item.className = 'todo-item';
  item.dataset.id = todo.id;
  if (todo.completed) {
    item.classList.add('is-completed');
  }

  // 勾選框與文字包在同一個 label 裡，點文字也能切換
  const label = document.createElement('label');
  label.className = 'todo-label';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'todo-checkbox';
  checkbox.checked = todo.completed;

  const text = document.createElement('span');
  text.className = 'todo-text';
  text.textContent = todo.text;

  label.append(checkbox, text);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'delete-button';
  deleteButton.textContent = '✕';
  deleteButton.setAttribute('aria-label', `刪除「${todo.text}」`);

  item.append(label, deleteButton);
  return item;
};

/** @type {(items: Todo[], filter: FilterType) => Todo[]} 依篩選條件取出要顯示的項目 */
const getVisibleTodos = (items, filter) => {
  if (filter === 'active') {
    return items.filter((todo) => !todo.completed);
  }
  if (filter === 'completed') {
    return items.filter((todo) => todo.completed);
  }
  return items;
};

/** @type {() => void} 更新篩選按鈕的選中樣式 */
const renderFilterButtons = () => {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
};

/** @type {(visibleCount: number) => void} 顯示「項目被篩選隱藏、不是被刪除」的提示 */
const renderFilterNotice = (visibleCount) => {
  const hiddenCount = todos.length - visibleCount;

  /** @type {string | null} */
  let message = null;
  if (hiddenItemNotice !== null) {
    // 剛剛勾選／取消勾選的項目不再符合目前篩選條件
    message = hiddenItemNotice;
  } else if (visibleCount === 0 && hiddenCount > 0) {
    // 篩選結果是空的，但其實還有其他項目
    message = `另有 ${hiddenCount} 項被「${FILTER_LABELS[currentFilter]}」篩選條件隱藏，資料並沒有被刪除。`;
  }

  if (message === null) {
    filterNotice.hidden = true;
    filterNoticeText.textContent = '';
    return;
  }
  filterNoticeText.textContent = message;
  filterNotice.hidden = false;
};

/** @type {(completedCount: number) => void} 依已完成數量更新「清除已完成」按鈕的停用狀態與 aria-label */
const renderClearCompletedButton = (completedCount) => {
  clearCompletedButton.disabled = completedCount === 0;
  if (completedCount === 0) {
    clearCompletedButton.setAttribute('aria-label', '清除已完成：目前沒有已完成的待辦事項');
  } else {
    clearCompletedButton.setAttribute('aria-label', `清除已完成：刪除全部 ${completedCount} 項已完成的待辦事項`);
  }
};

/** @type {() => void} 依目前狀態重新繪製整個清單 */
const render = () => {
  const visibleTodos = getVisibleTodos(todos, currentFilter);

  const fragment = document.createDocumentFragment();
  visibleTodos.forEach((todo) => {
    fragment.append(createTodoElement(todo));
  });
  todoList.replaceChildren(fragment);

  // 清單為空時顯示提示文字：完全沒資料時用預設文字，被篩選到沒東西時用對應文字
  if (todos.length === 0) {
    emptyState.textContent = EMPTY_MESSAGES.all;
  } else {
    emptyState.textContent = EMPTY_MESSAGES[currentFilter];
  }
  emptyState.hidden = visibleTodos.length > 0;

  renderFilterNotice(visibleTodos.length);

  // 未完成數量永遠以「全部資料」計算，不受篩選影響
  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成：${remaining} 項`;

  renderFilterButtons();
  renderClearCompletedButton(todos.length - remaining);
};

/** @type {() => void} 儲存並重新繪製 */
const commit = () => {
  saveTodos(todos);
  render();
};

// ==========================================================
// 操作
// ==========================================================

/** @type {(text: string) => void} 新增一筆待辦；空白內容不新增 */
const addTodo = (text) => {
  const trimmed = text.trim();
  if (trimmed === '') {
    return;
  }
  todos.push({ id: createId(), text: trimmed, completed: false });
  hiddenItemNotice = null;
  commit();
};

/** @type {(todo: Todo) => string} 組出「某項目被目前篩選條件隱藏」的說明文字 */
const buildHiddenItemNotice = (todo) => {
  let newStatus = '未完成';
  if (todo.completed) {
    newStatus = '已完成';
  }
  return `「${todo.text}」已改為${newStatus}，因此被「${FILTER_LABELS[currentFilter]}」篩選條件隱藏，並沒有被刪除。`;
};

/** @type {(id: string) => void} 切換某一筆的完成狀態；若因此不符合目前篩選條件，提示使用者它只是被隱藏 */
const toggleTodo = (id) => {
  /** @type {Todo | null} */
  let toggledTodo = null;
  todos = todos.map((todo) => {
    if (todo.id !== id) {
      return todo;
    }
    toggledTodo = { ...todo, completed: !todo.completed };
    return toggledTodo;
  });

  hiddenItemNotice = null;
  if (toggledTodo !== null) {
    const isStillVisible = getVisibleTodos([toggledTodo], currentFilter).length > 0;
    if (!isStillVisible) {
      hiddenItemNotice = buildHiddenItemNotice(toggledTodo);
    }
  }
  commit();
};

/** @type {(id: string) => void} 刪除某一筆待辦 */
const deleteTodo = (id) => {
  todos = todos.filter((todo) => todo.id !== id);
  hiddenItemNotice = null;
  commit();
};

/** @type {() => void} 一次刪除所有已完成的項目；不可逆，所以先跳出確認對話框 */
const clearCompleted = () => {
  const completedCount = todos.filter((todo) => todo.completed).length;
  if (completedCount === 0) {
    return;
  }

  const isConfirmed = window.confirm(`確定要刪除全部 ${completedCount} 項已完成的待辦事項嗎？這個動作無法復原。`);
  if (!isConfirmed) {
    return;
  }

  todos = todos.filter((todo) => !todo.completed);
  hiddenItemNotice = null;
  commit();
};

/** @type {(filter: FilterType) => void} 切換篩選條件（只影響畫面，不改資料），並記住這次的選擇 */
const setFilter = (filter) => {
  currentFilter = filter;
  hiddenItemNotice = null;
  saveFilter(filter);
  render();
};

// ==========================================================
// 深淺色主題
// ==========================================================

/** @type {(value: unknown) => value is Theme} 檢查是否為合法的主題值 */
const isTheme = (value) => {
  return value === 'light' || value === 'dark';
};

/** @type {() => Theme | null} 讀取使用者手動選過的主題；從沒切換過則回傳 null */
const loadStoredTheme = () => {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (isTheme(stored)) {
      return stored;
    }
    return null;
  } catch (error) {
    return null;
  }
};

/** @type {(theme: Theme) => void} 記住使用者手動選擇的主題 */
const saveTheme = (theme) => {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.warn('儲存主題設定失敗：', error);
  }
};

/** @type {() => Theme} 取得作業系統目前的深淺色設定 */
const getSystemTheme = () => {
  if (darkSchemeQuery.matches) {
    return 'dark';
  }
  return 'light';
};

/** @type {() => Theme} 決定要套用的主題：有手動選擇就用手動的，否則跟隨系統 */
const resolveTheme = () => {
  const storedTheme = loadStoredTheme();
  if (storedTheme !== null) {
    return storedTheme;
  }
  return getSystemTheme();
};

/** @type {(theme: Theme) => void} 套用主題，並更新切換按鈕的圖示與文字 */
const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;

  const content = THEME_TOGGLE_CONTENT[theme];
  themeToggleIcon.textContent = content.icon;
  themeToggleLabel.textContent = content.label;
  themeToggle.setAttribute('aria-label', content.ariaLabel);
};

/** @type {() => void} 在淺色 / 深色之間切換，並記住這次的手動選擇 */
const toggleTheme = () => {
  /** @type {Theme} */
  let nextTheme = 'dark';
  if (document.documentElement.dataset.theme === 'dark') {
    nextTheme = 'light';
  }
  saveTheme(nextTheme);
  applyTheme(nextTheme);
};

// ==========================================================
// 事件綁定
// ==========================================================

todoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addTodo(todoInput.value);
  todoInput.value = '';
  todoInput.focus();
});

// 使用事件委派：勾選框的變更
todoList.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.classList.contains('todo-checkbox')) {
    return;
  }
  const item = target.closest('.todo-item');
  if (item) {
    toggleTodo(item.dataset.id);
  }
});

// 使用事件委派：刪除按鈕
todoList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  const deleteButton = target.closest('.delete-button');
  if (!deleteButton) {
    return;
  }
  const item = deleteButton.closest('.todo-item');
  if (item) {
    deleteTodo(item.dataset.id);
  }
});

// 篩選按鈕
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    if (isFilterType(filter)) {
      setFilter(filter);
    }
  });
});

// 提示區的「顯示全部」按鈕：切回全部，讓使用者確認資料還在
showAllButton.addEventListener('click', () => {
  setFilter('all');
});

// 清除已完成按鈕
clearCompletedButton.addEventListener('click', clearCompleted);

// 深淺色切換按鈕
themeToggle.addEventListener('click', toggleTheme);

// 使用者沒手動選過主題時，作業系統切換深淺色要即時跟上
darkSchemeQuery.addEventListener('change', () => {
  if (loadStoredTheme() === null) {
    applyTheme(getSystemTheme());
  }
});

// 初次載入：先套用主題，再繪製畫面
applyTheme(resolveTheme());
render();
