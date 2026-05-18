// ─────────────────────────────────────────────────────────
// src/relatorio.js  —  Relatório semanal + exportação
// ─────────────────────────────────────────────────────────

let _weekLogs = [];

function weekStart() {
  const now = new Date(), d = now.getDay(), diff = d === 0 ? -6 : 1 - d;
  const ws = new Date(now); ws.setDate(now.getDate() + diff); ws.setHours(0, 0, 0, 0);
  return ws;
}

async function initRelatorio() {
  try {
    _weekLogs = await timeLogs.fetchWeek(weekStart());
  } catch (e) {
    console.warn('Erro ao carregar semana:', e.message);
    _weekLogs = [];
  }
  buildReport();
  updateWeekMetrics();
}

function updateWeekMetrics() {
  const ws  = weekStart();
  const wl  = _weekLogs;
  const wMs = wl.reduce((a, l) => {
    const s = new Date(`${l.date}T${l.start_time}`).getTime();
    const e = new Date(`${l.date}T${l.end_time}`).getTime();
    return a + (e - s);
  }, 0);
  const days = new Set(wl.map(l => l.date)).size || 1;
  if (el('m-semana')) el('m-semana').textContent = fmtHM(wMs);
  if (el('m-avg'))    el('m-avg').textContent    = fmtH(wMs / days);
}

function buildReport() {
  const ws = weekStart();
  const we = new Date(+ws + 6 * 86400000);
  const fmt = d => d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
  el('rep-range').textContent = `${fmt(ws)} – ${fmt(we)}`;

  // ── day bars
  const dayMs = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws); d.setDate(ws.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return _weekLogs.filter(l => l.date === key).reduce((a, l) => {
      const s = new Date(`${l.date}T${l.start_time}`).getTime();
      const e = new Date(`${l.date}T${l.end_time}`).getTime();
      return a + (e - s);
    }, 0);
  });
  const maxMs = Math.max(...dayMs, 1);
  const dn = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  el('week-bars').innerHTML = dn.map((d, i) => `
    <div class="dayrow">
      <div class="daylbl">${d}</div>
      <div class="barwrap"><div class="barfill" style="width:${Math.round(dayMs[i] / maxMs * 100)}%"></div></div>
      <div class="dayhrs">${fmtH(dayMs[i])}</div>
    </div>`).join('');

  // ── project dist
  const projMs = {};
  _weekLogs.forEach(l => {
    const s = new Date(`${l.date}T${l.start_time}`).getTime();
    const e = new Date(`${l.date}T${l.end_time}`).getTime();
    projMs[l.project] = (projMs[l.project] || 0) + (e - s);
  });
  const totalMs = Object.values(projMs).reduce((a, b) => a + b, 0) || 1;

  el('proj-dist').innerHTML = Object.entries(projMs)
    .sort((a, b) => b[1] - a[1])
    .map(([p, ms]) => `
      <div class="pjrow">
        <div class="ltag ${PTAG[p] || 'tg-o'}" style="flex:1">${p}</div>
        <div class="pjbw"><div class="pjbf" style="width:${Math.round(ms / totalMs * 100)}%;background:${PBARCOL[p] || '#888'}"></div></div>
        <div class="pjhrs">${fmtH(ms)}</div>
      </div>`).join('') || '<div class="empty">Sem dados de horas esta semana</div>';

  el('r-hrs').textContent   = fmtH(totalMs === 1 ? 0 : totalMs);
  el('r-projs').textContent = Object.keys(projMs).length;

  // ── tasks
  const today = new Date().toISOString().slice(0, 10);
  const done  = _tasks.filter(t => t.done && t.done_at && t.done_at >= ws.toISOString().slice(0, 10));
  const pend  = _tasks.filter(t => !t.done);
  el('r-done').textContent = done.length;
  el('r-pend').textContent = pend.length;

  el('rep-done').innerHTML = done.length
    ? done.map(t => `
        <div class="rtask">
          <span style="color:var(--green);flex-shrink:0">✓</span>
          <span class="ltag ${PTAG[t.project] || 'tg-o'}" style="font-size:10px">${t.project}</span>
          <span style="color:var(--text3);text-decoration:line-through">${t.text}</span>
        </div>`).join('')
    : '<div class="empty">Nenhuma</div>';

  el('rep-pend').innerHTML = pend.length
    ? pend.map(t => `
        <div class="rtask">
          <span style="color:var(--text3);flex-shrink:0">○</span>
          <span class="ltag ${PTAG[t.project] || 'tg-o'}" style="font-size:10px">${t.project}</span>
          <span>${t.text}</span>
        </div>`).join('')
    : '<div class="empty">Nenhuma</div>';
}

function buildTxt() {
  const ws  = weekStart();
  const we  = new Date(+ws + 6 * 86400000);
  const fmt = d => d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });

  const projMs = {};
  _weekLogs.forEach(l => {
    const s = new Date(`${l.date}T${l.start_time}`).getTime();
    const e = new Date(`${l.date}T${l.end_time}`).getTime();
    projMs[l.project] = (projMs[l.project] || 0) + (e - s);
  });
  const total = Object.values(projMs).reduce((a, b) => a + b, 0);
  const done  = _tasks.filter(t => t.done && t.done_at >= ws.toISOString().slice(0, 10));
  const pend  = _tasks.filter(t => !t.done);

  let txt = `RELATÓRIO SEMANAL — ${fmt(ws)} a ${fmt(we)}\n${'═'.repeat(44)}\n\n`;
  txt += `HORAS TOTAIS: ${fmtH(total)}\n\nPOR PROJETO:\n`;
  Object.entries(projMs).sort((a, b) => b[1] - a[1])
    .forEach(([p, ms]) => { txt += `  ${p.padEnd(14)} ${fmtH(ms)}\n`; });
  txt += `\nTAREFAS CONCLUÍDAS (${done.length}):\n`;
  done.forEach(t => { txt += `  [✓] [${t.project}] ${t.text}\n`; });
  txt += `\nPENDENTES (${pend.length}):\n`;
  pend.forEach(t => { txt += `  [ ] [${t.project}] ${t.text}\n`; });
  txt += `\n${'─'.repeat(44)}\nGerado em ${new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n`;
  return txt;
}

function doCopy() {
  navigator.clipboard.writeText(buildTxt()).then(() => {
    const ok = el('copy-ok'); ok.style.display = 'block';
    setTimeout(() => ok.style.display = 'none', 2500);
  });
}

function doExport() {
  const blob = new Blob([buildTxt()], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `relatorio-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
}
