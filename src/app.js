// ─────────────────────────────────────────────────────────
// src/app.js  —  Init, navegação, relógio, constantes
// ─────────────────────────────────────────────────────────

// ── Projetos (edita aqui para adicionar/remover) ─────────
const PROJECTS = ['LisbonFleet', 'CliqueReserve', 'AURA', 'Pessoal', 'Outros'];

// ── Cores por projeto ────────────────────────────────────
const PTAG    = { LisbonFleet:'tg-l', CliqueReserve:'tg-c', AURA:'tg-a', Pessoal:'tg-p', Outros:'tg-o' };
const PDOT    = { LisbonFleet:'dt-l', CliqueReserve:'dt-c', AURA:'dt-a', Pessoal:'dt-p', Outros:'dt-o' };
const PBARCOL = { LisbonFleet:'#60a5fa', CliqueReserve:'#7ee8a2', AURA:'#f0c040', Pessoal:'#aaa', Outros:'#a78bfa' };

// ── Utils ────────────────────────────────────────────────
const el     = id => document.getElementById(id);
const pad    = n  => String(n).padStart(2, '0');
const fmtHM  = ms => { const t = Math.floor(ms / 60000), h = Math.floor(t / 60), m = t % 60; return `${h}h ${pad(m)}m`; };
const fmtH   = ms => (ms / 3600000).toFixed(1) + 'h';

// ── Clock ────────────────────────────────────────────────
function initClock() {
  const tick = () => {
    const n = new Date();
    const s = `${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
    if (el('clock-desk')) el('clock-desk').textContent = s;
    if (el('clock-mob'))  el('clock-mob').textContent  = s;
  };
  tick();
  setInterval(tick, 1000);

  const now = new Date();
  const ds  = now.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const cap = ds.charAt(0).toUpperCase() + ds.slice(1);
  if (el('date-desk'))  el('date-desk').textContent  = ds;
  if (el('today-sub'))  el('today-sub').textContent  = cap;
}

// ── Navigation ───────────────────────────────────────────
let _currentSection = 'ponto';

async function go(name) {
  ['ponto', 'tarefas', 'relatorio'].forEach(n => {
    el('sec-' + n)?.classList.toggle('on', n === name);
    el('nav-' + n)?.classList.toggle('on', n === name);
    el('bn-'  + n)?.classList.toggle('on', n === name);
  });
  _currentSection = name;
  document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'relatorio') await initRelatorio();
  if (name === 'tarefas'  ) await initTarefas();
}

// ── Build the full app shell ─────────────────────────────
function buildAppShell(userEmail) {
  const projOpts = PROJECTS.map(p => `<option value="${p}">${p}</option>`).join('');

  document.getElementById('app').innerHTML = `
  <div class="shell">

    <!-- TOP BAR mobile -->
    <header class="topbar">
      <div class="topbar-logo">dev<em>/</em>track</div>
      <div class="topbar-clock" id="clock-mob">--:--:--</div>
    </header>

    <div class="mid">

      <!-- SIDEBAR desktop -->
      <nav class="sidebar">
        <div class="sb-logo">dev<em>/</em>track</div>
        <div class="sb-clock">
          <div class="sb-time" id="clock-desk">--:--:--</div>
          <div class="sb-date"  id="date-desk">—</div>
          <div class="sb-loc">
            <div class="sb-dot" id="sb-dot"></div>
            <span id="sb-loc-txt">localização desativada</span>
          </div>
        </div>
        <div class="sb-sec">Diário</div>
        <div class="sb-nav on" id="nav-ponto"    onclick="go('ponto')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Registo de Ponto
        </div>
        <div class="sb-nav"    id="nav-tarefas"  onclick="go('tarefas')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          Tarefas
        </div>
        <div class="sb-sec">Análise</div>
        <div class="sb-nav"    id="nav-relatorio" onclick="go('relatorio')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          Relatório Semanal
        </div>
        <div style="flex:1"></div>
        <div style="padding:14px 18px;border-top:1px solid var(--border)">
          <div style="font-size:11px;color:var(--text3);margin-bottom:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${userEmail}</div>
          <button onclick="doLogout()" style="font-size:11px;color:var(--text3);background:none;border:none;cursor:pointer;padding:0;font-family:var(--sans)">Sair →</button>
        </div>
      </nav>

      <!-- MAIN -->
      <main class="main">

        <!-- ── PONTO ── -->
        <div class="sec on" id="sec-ponto">
          <div class="pg-title">Registo de Ponto</div>
          <div class="pg-sub"  id="today-sub">—</div>

          <!-- LOCATION CARD -->
          <div class="loc-wrap">
            <div class="loc-pin" id="loc-pin">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            </div>
            <div class="loc-info">
              <div class="loc-place" id="loc-place">Localização não ativa</div>
              <div class="loc-coord" id="loc-coord"></div>
              <div class="loc-msg"   id="loc-msg" style="color:var(--text3)">Clica em Ativar GPS para registar o teu local de trabalho</div>
            </div>
            <button class="loc-btn" id="loc-btn" onclick="locToggle()">Ativar GPS</button>
          </div>

          <!-- METRICS -->
          <div class="mgrid g4">
            <div class="mc"><div class="ml">Hoje</div><div class="mv" id="m-hoje">0h 00m</div><div class="ms" id="m-hoje-s">sem registos</div></div>
            <div class="mc"><div class="ml">Esta semana</div><div class="mv" id="m-semana">0h 00m</div><div class="ms">acumulado</div></div>
            <div class="mc"><div class="ml">Registos hoje</div><div class="mv" id="m-n">0</div><div class="ms">entradas</div></div>
            <div class="mc"><div class="ml">Média diária</div><div class="mv" id="m-avg">—</div><div class="ms">esta semana</div></div>
          </div>

          <!-- FORM -->
          <div class="card">
            <div class="card-h">Novo registo de horas</div>
            <div class="fg">
              <div><label class="flbl">Data</label><input type="date" id="f-date"></div>
              <div><label class="flbl">Projeto</label><select id="f-proj">${projOpts}</select></div>
              <div><label class="flbl">Hora de entrada</label><input type="time" id="f-start" oninput="calcDur()"></div>
              <div><label class="flbl">Hora de saída</label><input type="time" id="f-end" oninput="calcDur()"></div>
              <div class="fspan"><label class="flbl">Nota (opcional)</label><input type="text" id="f-note" placeholder="Ex: reunião cliente, feature X, deploy…"></div>
              <div class="durbox fspan">
                <span class="dur-lbl">Duração</span>
                <span id="dur-out" class="dur-hint">— preenche os horários</span>
              </div>
            </div>
            <div class="btn-row"><button class="btn btn-g" onclick="saveEntry()">Guardar registo</button></div>
            <div class="errtxt" id="form-err"></div>
          </div>

          <div class="card">
            <div class="card-h">Registos de hoje</div>
            <div class="loglist" id="log-list"><div class="empty">Nenhum registo ainda</div></div>
          </div>
        </div>

        <!-- ── TAREFAS ── -->
        <div class="sec" id="sec-tarefas">
          <div class="pg-title">Tarefas</div>
          <div class="pg-sub">Lista diária por projeto</div>
          <div class="mgrid g3">
            <div class="mc"><div class="ml">A fazer</div><div class="mv" id="t-todo">0</div></div>
            <div class="mc"><div class="ml">Concluídas hoje</div><div class="mv" id="t-done">0</div></div>
            <div class="mc"><div class="ml">Total pendentes</div><div class="mv" id="t-pend">0</div></div>
          </div>
          <div class="card">
            <div class="card-h">Nova tarefa</div>
            <div class="fg">
              <div class="fspan"><label class="flbl">Descrição</label><input type="text" id="t-inp" placeholder="Descreve a tarefa…" onkeydown="if(event.key==='Enter')addTask()"></div>
              <div><label class="flbl">Projeto</label><select id="t-proj">${projOpts}</select></div>
              <div style="display:flex;flex-direction:column;justify-content:flex-end">
                <button class="btn btn-g" onclick="addTask()" style="width:100%">+ Adicionar</button>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="filters">
              <button class="pill on"  data-f="all"           onclick="setFilter('all')">Todas</button>
              ${PROJECTS.map(p => `<button class="pill" data-f="${p}" onclick="setFilter('${p}')">${p}</button>`).join('')}
              <button class="pill"     data-f="pending"       onclick="setFilter('pending')">Pendentes</button>
            </div>
            <div id="task-list"></div>
          </div>
        </div>

        <!-- ── RELATÓRIO ── -->
        <div class="sec" id="sec-relatorio">
          <div class="pg-title">Relatório Semanal</div>
          <div class="pg-sub" id="rep-range">—</div>
          <div class="mgrid g4">
            <div class="mc"><div class="ml">Total horas</div><div class="mv" id="r-hrs">—</div></div>
            <div class="mc"><div class="ml">Concluídas</div><div class="mv" id="r-done">0</div></div>
            <div class="mc"><div class="ml">Pendentes</div><div class="mv" id="r-pend">0</div></div>
            <div class="mc"><div class="ml">Projetos</div><div class="mv" id="r-projs">0</div></div>
          </div>
          <div class="card"><div class="card-h">Horas por dia</div><div id="week-bars"></div></div>
          <div class="card"><div class="card-h">Distribuição por projeto</div><div id="proj-dist"></div></div>
          <div class="card">
            <div class="card-h">Concluídas esta semana</div><div id="rep-done"></div>
            <div class="divider"></div>
            <div class="card-h" style="margin-top:2px">Pendentes</div><div id="rep-pend"></div>
            <div class="btn-row" style="margin-top:14px">
              <button class="btn" onclick="doCopy()">Copiar relatório</button>
              <button class="btn" onclick="doExport()">Exportar .txt</button>
            </div>
            <div class="copyok" id="copy-ok">✓ copiado para a área de transferência</div>
          </div>
        </div>

      </main>
    </div>

    <!-- BOTTOM NAV mobile -->
    <nav class="botnav">
      <div class="bn-inner">
        <div class="bn on" id="bn-ponto"    onclick="go('ponto')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>Ponto
        </div>
        <div class="bn"    id="bn-tarefas"  onclick="go('tarefas')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>Tarefas
        </div>
        <div class="bn"    id="bn-relatorio" onclick="go('relatorio')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>Relatório
        </div>
      </div>
    </nav>
  </div>
  `;
}

// ── Init full app (after login) ──────────────────────────
async function initApp() {
  const session = auth.restore() || window._session;
  if (!session) { renderAuthScreen(); return; }

  buildAppShell(session.email || '');
  initClock();
  await initPonto();
}

function doLogout() {
  auth.signOut();
  renderAuthScreen();
}
