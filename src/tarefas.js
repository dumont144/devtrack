// ─────────────────────────────────────────────────────────
// src/tarefas.js  —  Gestão de tarefas
// ─────────────────────────────────────────────────────────

let _tasks = [];
let _filter = 'all';

async function initTarefas() {
  try {
    _tasks = await tasks.fetchAll();
  } catch (e) {
    console.warn('Erro ao carregar tarefas:', e.message);
    _tasks = [];
  }
  renderTasks();
}

async function addTask() {
  const inp  = document.getElementById('t-inp');
  const proj = document.getElementById('t-proj').value;
  const text = inp.value.trim();
  if (!text) return;

  const btn = document.querySelector('[onclick="addTask()"]');
  btn.textContent = '…'; btn.disabled = true;

  try {
    const today = new Date().toISOString().slice(0, 10);
    const [saved] = await tasks.add({ text, project: proj, done: false, created_at: today });
    _tasks.unshift(saved);
    inp.value = '';
    renderTasks();
  } catch (e) {
    alert('Erro ao adicionar tarefa: ' + e.message);
  } finally {
    btn.textContent = '+ Adicionar'; btn.disabled = false;
  }
}

async function toggleTask(id) {
  const t = _tasks.find(t => t.id === id);
  if (!t) return;
  const done = !t.done;
  try {
    await tasks.toggle(id, done);
    t.done   = done;
    t.done_at = done ? new Date().toISOString().slice(0, 10) : null;
    renderTasks();
  } catch (e) {
    alert('Erro: ' + e.message);
  }
}

async function deleteTask(id) {
  try {
    await tasks.remove(id);
    _tasks = _tasks.filter(t => t.id !== id);
    renderTasks();
  } catch (e) {
    alert('Erro ao apagar: ' + e.message);
  }
}

function setFilter(f) {
  _filter = f;
  document.querySelectorAll('.pill').forEach(b => b.classList.toggle('on', b.dataset.f === f));
  renderTasks();
}

function renderTasks() {
  let list = [..._tasks];
  if (_filter === 'pending') list = list.filter(t => !t.done);
  else if (_filter === 'done') list = list.filter(t => t.done);
  else if (_filter !== 'all') list = list.filter(t => t.project === _filter);
  list.sort((a, b) => a.done - b.done);

  const today = new Date().toISOString().slice(0, 10);
  el('t-todo').textContent  = _tasks.filter(t => !t.done).length;
  el('t-done').textContent  = _tasks.filter(t => t.done && t.done_at === today).length;
  el('t-pend').textContent  = _tasks.filter(t => !t.done).length;

  const container = document.getElementById('task-list');
  if (!list.length) { container.innerHTML = '<div class="empty">Nenhuma tarefa</div>'; return; }

  container.innerHTML = list.map(t => `
    <div class="titem">
      <input class="tcb" type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTask('${t.id}')">
      <div class="ttxt ${t.done ? 'done' : ''}">${t.text}</div>
      <div class="ltag ${PTAG[t.project] || 'tg-o'}" style="font-size:10px">${t.project}</div>
      <button class="xbtn" onclick="deleteTask('${t.id}')">×</button>
    </div>`).join('');
}
