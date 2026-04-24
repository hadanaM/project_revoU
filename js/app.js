/* ===================================================
   Personal Dashboard — app.js
   Fitur: Greeting, Focus Timer, To-Do List, Quick Links
   Storage: localStorage
=================================================== */

// ─── STORAGE HELPERS ────────────────────────────────
const store = {
  get: (key, fallback = null) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
};

// ─── THEME ──────────────────────────────────────────
const themeToggle = document.getElementById('themeToggle');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  store.set('theme', theme);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

applyTheme(store.get('theme', 'light'));

// ─── GREETING & DATETIME ────────────────────────────
const greetingEl = document.getElementById('greeting');
const datetimeEl = document.getElementById('datetime');
const editNameBtn = document.getElementById('editNameBtn');
const nameModal   = document.getElementById('nameModal');
const nameInput   = document.getElementById('nameInput');
const saveNameBtn = document.getElementById('saveNameBtn');
const cancelNameBtn = document.getElementById('cancelNameBtn');

function getGreetingWord() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return 'Selamat Pagi';
  if (h >= 12 && h < 15) return 'Selamat Siang';
  if (h >= 15 && h < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

function formatDatetime() {
  const now = new Date();
  const days = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const months = ['Januari','Februari','Maret','April','Mei','Juni',
                  'Juli','Agustus','September','Oktober','November','Desember'];
  const day  = days[now.getDay()];
  const date = now.getDate();
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  const time = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return `${day}, ${date} ${month} ${year} — ${time}`;
}

function updateGreeting() {
  const name = store.get('userName', '');
  const word = getGreetingWord();
  greetingEl.textContent = name ? `${word}, ${name}! 👋` : `${word}! 👋`;
  datetimeEl.textContent = formatDatetime();
}

// Update setiap detik
updateGreeting();
setInterval(updateGreeting, 1000);

// Modal nama
editNameBtn.addEventListener('click', () => {
  nameInput.value = store.get('userName', '');
  nameModal.classList.remove('hidden');
  nameInput.focus();
});

saveNameBtn.addEventListener('click', () => {
  const val = nameInput.value.trim();
  store.set('userName', val);
  nameModal.classList.add('hidden');
  updateGreeting();
});

cancelNameBtn.addEventListener('click', () => nameModal.classList.add('hidden'));

nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveNameBtn.click();
  if (e.key === 'Escape') cancelNameBtn.click();
});

nameModal.addEventListener('click', (e) => {
  if (e.target === nameModal) cancelNameBtn.click();
});

// Tampilkan modal nama jika belum ada nama
if (!store.get('userName')) {
  nameModal.classList.remove('hidden');
  nameInput.focus();
}

// ─── FOCUS TIMER ────────────────────────────────────
const timerDisplay  = document.getElementById('timerDisplay');
const timerDuration = document.getElementById('timerDuration');
const startBtn      = document.getElementById('startBtn');
const stopBtn       = document.getElementById('stopBtn');
const resetBtn      = document.getElementById('resetBtn');

let timerInterval = null;
let secondsLeft   = 0;
let isRunning     = false;

function getDurationSeconds() {
  const val = parseInt(timerDuration.value, 10);
  return (isNaN(val) || val < 1) ? 25 * 60 : val * 60;
}

function formatTime(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function renderTimer() {
  timerDisplay.textContent = formatTime(secondsLeft);
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  secondsLeft = getDurationSeconds();
  renderTimer();
  startBtn.disabled = false;
  stopBtn.disabled  = true;
  timerDuration.disabled = false;
}

resetTimer();

timerDuration.addEventListener('change', () => {
  if (!isRunning) resetTimer();
});

startBtn.addEventListener('click', () => {
  if (isRunning) return;
  if (secondsLeft <= 0) secondsLeft = getDurationSeconds();
  isRunning = true;
  startBtn.disabled = true;
  stopBtn.disabled  = false;
  timerDuration.disabled = true;

  timerInterval = setInterval(() => {
    secondsLeft--;
    renderTimer();
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      startBtn.disabled = false;
      stopBtn.disabled  = true;
      timerDuration.disabled = false;
      timerDisplay.textContent = '00:00';
      // Notifikasi selesai
      if (Notification.permission === 'granted') {
        new Notification('⏱ Fokus Selesai!', { body: 'Waktunya istirahat sejenak.' });
      } else {
        alert('⏱ Waktu fokus selesai! Waktunya istirahat.');
      }
    }
  }, 1000);
});

stopBtn.addEventListener('click', () => {
  clearInterval(timerInterval);
  isRunning = false;
  startBtn.disabled = false;
  stopBtn.disabled  = true;
  timerDuration.disabled = false;
});

resetBtn.addEventListener('click', resetTimer);

// Minta izin notifikasi
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

// ─── TO-DO LIST ─────────────────────────────────────
const todoInput  = document.getElementById('todoInput');
const addTodoBtn = document.getElementById('addTodoBtn');
const todoList   = document.getElementById('todoList');

let todos = store.get('todos', []);

function saveTodos() { store.set('todos', todos); }

function renderTodos() {
  todoList.innerHTML = '';
  if (todos.length === 0) {
    todoList.innerHTML = '<li style="color:var(--text-muted);font-size:0.85rem;text-align:center;padding:12px">Belum ada tugas. Tambahkan sekarang!</li>';
    return;
  }
  todos.forEach((todo, i) => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.done ? ' done' : '');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => {
      todos[i].done = checkbox.checked;
      saveTodos();
      renderTodos();
    });

    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    textSpan.textContent = todo.text;

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    // Tombol edit
    const editBtn = document.createElement('button');
    editBtn.textContent = '✏️';
    editBtn.title = 'Edit';
    editBtn.addEventListener('click', () => {
      // Ganti teks dengan input
      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'todo-edit-input';
      editInput.value = todo.text;
      li.replaceChild(editInput, textSpan);
      editInput.focus();

      const saveEdit = () => {
        const newText = editInput.value.trim();
        if (newText) { todos[i].text = newText; saveTodos(); }
        renderTodos();
      };
      editInput.addEventListener('blur', saveEdit);
      editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveEdit();
        if (e.key === 'Escape') renderTodos();
      });
    });

    // Tombol hapus
    const delBtn = document.createElement('button');
    delBtn.textContent = '🗑️';
    delBtn.title = 'Hapus';
    delBtn.addEventListener('click', () => {
      todos.splice(i, 1);
      saveTodos();
      renderTodos();
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    li.appendChild(checkbox);
    li.appendChild(textSpan);
    li.appendChild(actions);
    todoList.appendChild(li);
  });
}

function addTodo() {
  const text = todoInput.value.trim();
  if (!text) return;
  todos.push({ text, done: false });
  saveTodos();
  renderTodos();
  todoInput.value = '';
  todoInput.focus();
}

addTodoBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTodo(); });

renderTodos();

// ─── QUICK LINKS ────────────────────────────────────
const linkNameInput = document.getElementById('linkName');
const linkUrlInput  = document.getElementById('linkUrl');
const addLinkBtn    = document.getElementById('addLinkBtn');
const linksList     = document.getElementById('linksList');

let links = store.get('quickLinks', []);

function saveLinks() { store.set('quickLinks', links); }

function getFavicon(url) {
  try {
    const origin = new URL(url).origin;
    return `https://www.google.com/s2/favicons?domain=${origin}&sz=16`;
  } catch { return ''; }
}

function renderLinks() {
  linksList.innerHTML = '';
  if (links.length === 0) {
    linksList.innerHTML = '<span style="color:var(--text-muted);font-size:0.85rem">Belum ada link. Tambahkan favoritmu!</span>';
    return;
  }
  links.forEach((link, i) => {
    const item = document.createElement('div');
    item.className = 'link-item';

    const favicon = document.createElement('img');
    favicon.src = getFavicon(link.url);
    favicon.width = 16; favicon.height = 16;
    favicon.onerror = () => favicon.style.display = 'none';

    const a = document.createElement('a');
    a.href = link.url;
    a.textContent = link.name;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const delBtn = document.createElement('button');
    delBtn.className = 'link-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Hapus';
    delBtn.addEventListener('click', () => {
      links.splice(i, 1);
      saveLinks();
      renderLinks();
    });

    item.appendChild(favicon);
    item.appendChild(a);
    item.appendChild(delBtn);
    linksList.appendChild(item);
  });
}

function addLink() {
  const name = linkNameInput.value.trim();
  let url    = linkUrlInput.value.trim();
  if (!name || !url) return;
  // Tambah https:// jika tidak ada protokol
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  links.push({ name, url });
  saveLinks();
  renderLinks();
  linkNameInput.value = '';
  linkUrlInput.value  = '';
  linkNameInput.focus();
}

addLinkBtn.addEventListener('click', addLink);
linkUrlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addLink(); });

renderLinks();
