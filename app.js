'use strict';

/**
 * 單筆待辦事項的資料結構
 * @typedef {{ id: string, text: string, completed: boolean }} Todo
 */

// ==========================================================
// 常數與 DOM 元素
// ==========================================================

/** @type {string} localStorage 中存放待辦清單的鍵名 */
const STORAGE_KEY = 'todo-app.todos';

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

// ==========================================================
// 狀態
// ==========================================================

/** @type {Todo[]} 目前的待辦清單 */
let todos = loadTodos();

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

/** @type {() => void} 依目前狀態重新繪製整個清單 */
const render = () => {
  const fragment = document.createDocumentFragment();
  todos.forEach((todo) => {
    fragment.append(createTodoElement(todo));
  });
  todoList.replaceChildren(fragment);

  // 清單為空時顯示提示文字
  emptyState.hidden = todos.length > 0;

  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成：${remaining} 項`;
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
  commit();
};

/** @type {(id: string) => void} 切換某一筆的完成狀態 */
const toggleTodo = (id) => {
  todos = todos.map((todo) => {
    if (todo.id !== id) {
      return todo;
    }
    return { ...todo, completed: !todo.completed };
  });
  commit();
};

/** @type {(id: string) => void} 刪除某一筆待辦 */
const deleteTodo = (id) => {
  todos = todos.filter((todo) => todo.id !== id);
  commit();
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

// 初次載入時繪製畫面
render();
