// ─────────────────────────────────────────────────────────
// src/ponto.js  —  Registo de ponto + GPS
// ─────────────────────────────────────────────────────────

let _watchId  = null;
let _gps      = null;
let _todayLogs = [];

// ── GPS ──────────────────────────────────────────────────
function locToggle() {
  _watchId !== null ? locStop() : locStart();
}

function locStart() {
  if (!('geolocation' in navigator)) {
    locUI({ place:'GPS não suportado', coord:'', msg:'O teu browser não suporta geolocalização', msgColor:'var(--red)', btn:'N/D', on:false, disabled:true, pulse:false });
    return;
  }
  locUI({ place:'A obter localização…', coord:'', msg:'Aguarda…', msgColor:'var(--amber)', btn:'A obter…', on:false, disabled:true, pulse:false });
  _watchId = navigator.geolocation.watchPosition(locOk, locErr, {
    enableHighAccuracy: true,
    maximumAge: 15000,
    timeout: 20000,
  });
}

function locStop() {
  if (_watchId !== null) { navigator.geolocation.clearWatch(_watchId); _watchId = null; }
  _gps = null;
  locUI({ place:'Localização não ativa', coord:'', msg:'Clica em Ativar GPS para registar o local de trabalho', msgColor:'var(--text3)', btn:'Ativar GPS', on:false, disabled:false, pulse:false });
  setSidebarLoc(false, 'localização desativada');
}

async function locOk(pos) {
  const { latitude: lat, longitude: lon, accuracy: acc } = pos.coords;
  _gps = { lat, lon, acc };
  const coord = `${lat.toFixed(5)}° N   ${lon.toFixed(5)}° E   ±${Math.round(acc)}m`;

  locUI({ place:'A identificar zona…', coord, msg:'Localização ativa', msgColor:'var(--green)', btn:'Parar GPS', on:true, disabled:false, pulse:true });
  setSidebarLoc(true, 'a identificar…');

  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=pt`
    );
    if (!r.ok) throw 0;
    const d = await r.json();
    const a = d.address || {};
    const parts = [a.road, a.suburb || a.neighbourhood, a.city || a.town || a.village || a.municipality].filter(Boolean);
    const place = parts.length ? parts.join(', ') : (d.display_name || '').split(',').slice(0, 2).join(', ').trim();
    _gps.place = place;
    locUI({ place, coord, msg:'Localização ativa e a atualizar', msgColor:'var(--green)', btn:'Parar GPS', on:true, disabled:false, pulse:true });
    setSidebarLoc(true, place);
  } catch {
    _gps.place = '';
    locUI({ place:'Localização obtida', coord, msg:'Localização ativa', msgColor:'var(--green)', btn:'Parar GPS', on:true, disabled:false, pulse:true });
    setSidebarLoc(true, 'localização ativa');
  }
}

function locErr(e) {
  const msgs = {
    1: 'Permissão negada — ativa o GPS nas definições do browser',
    2: 'Sinal GPS indisponível',
    3: 'Tempo esgotado — tenta novamente',
  };
  locUI({ place:'Erro de localização', coord:'', msg: msgs[e.code] || 'Erro', msgColor:'var(--red)', btn:'Tentar novamente', on:false, disabled:false, pulse:false });
  _watchId = null;
  setSidebarLoc(false, 'erro de localização');
}

function locUI({ place, coord, msg, msgColor, btn, on, disabled, pulse }) {
  const $ = id => document.getElementById(id);
  if ($('loc-place')) $('loc-place').textContent = place;
  if ($('loc-coord')) $('loc-coord').textContent = coord;
  if ($('loc-msg'))   { $('loc-msg').textContent = msg; $('loc-msg').style.color = msgColor; }
  if ($('loc-btn'))   {
    $('loc-btn').textContent = btn;
    $('loc-btn').disabled    = disabled;
    $('loc-btn').className   = on ? 'loc-btn on' : 'loc-btn';
  }
  if ($('loc-pin'))   $('loc-pin').className = `loc-pin${pulse ? ' pulse' : ''}`;
}

function setSidebarLoc(active, text) {
  const dot = document.getElementById('sb-dot');
  const txt = document.getElementById('sb-loc-txt');
  if (dot) dot.className = `sb-dot${active ? ' on' : ''}`;
  if (txt) txt.textContent = text;
}

// ── Duration preview ─────────────────────────────────────
function calcDur() {
  const sv = document.getElementById('f-start').value;
  const ev = document.getElementById('f-end').value;
  const dv = document.getElementById('f-date').value;
  const el = document.getElementById('dur-out');
  if (!sv || !ev || !dv) { el.className = 'dur-hint'; el.textContent = '— preenche os horários'; return; }
  const diff = timeMs(dv, ev) - timeMs(dv, sv);
  if (diff <= 0) { el.className = 'dur-err'; el.textContent = '⚠ saída antes da entrada'; }
  else           { el.className = 'dur-val'; el.textContent = fmtHM(diff); }
}

function timeMs(dateStr, timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date(dateStr + 'T00:00:00');
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

// ── Save entry ───────────────────────────────────────────
async function saveEntry() {
  const dv   = document.getElementById('f-date').value;
  const sv   = document.getElementById('f-start').value;
  const ev   = document.getElementById('f-end').value;
  const proj = document.getElementById('f-proj').value;
  const note = document.getElementById('f-note').value.trim();
  const err  = document.getElementById('form-err');

  if (!dv || !sv || !ev) {
    err.textContent = 'Preenche a data, hora de entrada e hora de saída.';
    err.style.display = 'block'; return;
  }
  const diff = timeMs(dv, ev) - timeMs(dv, sv);
  if (diff <= 0) {
    err.textContent = 'A saída tem de ser posterior à entrada.';
    err.style.display = 'block'; return;
  }
  err.style.display = 'none';

  const btn = document.querySelector('[onclick="saveEntry()"]');
  btn.textContent = 'A guardar…'; btn.disabled = true;

  try {
    const entry = {
      date: dv, start_time: sv, end_time: ev, project: proj, note,
      ..._gps ? { lat: _gps.lat, lon: _gps.lon, place: _gps.place || '' } : {},
    };
    const [saved] = await timeLogs.add(entry);
    _todayLogs.unshift(saved);
    document.getElementById('f-start').value = '';
    document.getElementById('f-end').value   = '';
    document.getElementById('f-note').value  = '';
    const dout = document.getElementById('dur-out');
    dout.className = 'dur-hint'; dout.textContent = '— preenche os horários';
    renderLog(); updateMetrics();
  } catch (e) {
    err.textContent = 'Erro ao guardar: ' + (e.message || 'tenta novamente');
    err.style.display = 'block';
  } finally {
    btn.textContent = 'Guardar registo'; btn.disabled = false;
  }
}

async function deleteLog(id) {
  try {
    await timeLogs.remove(id);
    _todayLogs = _todayLogs.filter(l => l.id !== id);
    renderLog(); updateMetrics();
  } catch (e) { alert('Erro ao apagar: ' + e.message); }
}

// ── Render today's log ───────────────────────────────────
function renderLog() {
  const el = document.getElementById('log-list');
  if (!_todayLogs.length) { el.innerHTML = '<div class="empty">Nenhum registo ainda</div>'; return; }

  el.innerHTML = _todayLogs.map(l => {
    const sMs = new Date(`${l.date}T${l.start_time}`).getTime();
    const eMs = new Date(`${l.date}T${l.end_time}`).getTime();
    const note = l.note || (l.place ? `📍 ${l.place}` : '');
    return `
    <div class="logitem">
      <div class="ldot ${PDOT[l.project] || 'dt-o'}"></div>
      <div class="ltag ${PTAG[l.project] || 'tg-o'}">${l.project}</div>
      <div class="lnote">${note}</div>
      <div class="ltime">${l.start_time.slice(0,5)} → ${l.end_time.slice(0,5)}</div>
      <div class="ldur">${fmtH(eMs - sMs)}</div>
      <button class="xbtn" onclick="deleteLog('${l.id}')">×</button>
    </div>`;
  }).join('');
}

function updateMetrics() {
  const today = new Date().toISOString().slice(0, 10);
  const todayMs = _todayLogs.reduce((a, l) => {
    const s = new Date(`${l.date}T${l.start_time}`).getTime();
    const e = new Date(`${l.date}T${l.end_time}`).getTime();
    return a + (e - s);
  }, 0);

  el('m-hoje').textContent   = fmtHM(todayMs);
  el('m-hoje-s').textContent = _todayLogs.length
    ? `${_todayLogs.length} registo${_todayLogs.length > 1 ? 's' : ''}`
    : 'sem registos';
  el('m-n').textContent = _todayLogs.length;

  // week metrics computed from Supabase data in relatorio.js
  updateWeekMetrics();
}

async function initPonto() {
  document.getElementById('f-date').value = new Date().toISOString().slice(0, 10);
  try {
    _todayLogs = await timeLogs.fetchToday();
  } catch (e) {
    console.warn('Erro ao carregar registos:', e.message);
    _todayLogs = [];
  }
  renderLog();
  updateMetrics();
}
