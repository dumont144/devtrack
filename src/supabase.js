// ─────────────────────────────────────────────────────────
// src/supabase.js  —  Supabase client + DB helpers
// ─────────────────────────────────────────────────────────

const SUPABASE_URL  = 'https://SEU_PROJECT_ID.supabase.co';
const SUPABASE_KEY  = 'SUA_ANON_KEY_AQUI';

// ── lightweight Supabase REST client (no npm needed) ─────
const db = {
  url: SUPABASE_URL,
  key: SUPABASE_KEY,

  _headers(extra = {}) {
    return {
      'Content-Type': 'application/json',
      'apikey': this.key,
      'Authorization': `Bearer ${this._token || this.key}`,
      'Prefer': 'return=representation',
      ...extra,
    };
  },

  _token: null,

  setToken(token) { this._token = token; },
  clearToken()    { this._token = null; },

  // ── REST helpers ─────────────────────────────────────
  async select(table, query = '') {
    const r = await fetch(`${this.url}/rest/v1/${table}?${query}&order=created_at.desc`, {
      headers: this._headers({ 'Accept': 'application/json' }),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },

  async insert(table, body) {
    const r = await fetch(`${this.url}/rest/v1/${table}`, {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },

  async update(table, id, body) {
    const r = await fetch(`${this.url}/rest/v1/${table}?id=eq.${id}`, {
      method: 'PATCH',
      headers: this._headers(),
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },

  async remove(table, id) {
    const r = await fetch(`${this.url}/rest/v1/${table}?id=eq.${id}`, {
      method: 'DELETE',
      headers: this._headers(),
    });
    if (!r.ok) throw new Error(await r.text());
    return true;
  },
};

// ── Auth helpers ─────────────────────────────────────────
const auth = {
  async signUp(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
      body: JSON.stringify({ email, password }),
    });
    const d = await r.json();
    if (d.error) throw new Error(d.error.message || d.msg);
    if (d.access_token) db.setToken(d.access_token);
    return d;
  },

  async signIn(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
      body: JSON.stringify({ email, password }),
    });
    const d = await r.json();
    if (d.error) throw new Error(d.error_description || d.error);
    db.setToken(d.access_token);
    sessionStorage.setItem('dt_session', JSON.stringify({
      access_token: d.access_token,
      user_id: d.user?.id,
      email: d.user?.email,
    }));
    return d;
  },

  signOut() {
    db.clearToken();
    sessionStorage.removeItem('dt_session');
    window._userId = null;
  },

  restore() {
    try {
      const s = JSON.parse(sessionStorage.getItem('dt_session'));
      if (s?.access_token) {
        db.setToken(s.access_token);
        window._userId = s.user_id;
        return s;
      }
    } catch (e) {}
    return null;
  },
};

// ── Time logs ────────────────────────────────────────────
const timeLogs = {
  async fetchWeek(weekStart) {
    const from = weekStart.toISOString().slice(0, 10);
    const to   = new Date(+weekStart + 6 * 86400000).toISOString().slice(0, 10);
    return db.select('time_logs',
      `user_id=eq.${window._userId}&date=gte.${from}&date=lte.${to}&select=*`
    );
  },

  async fetchToday() {
    const today = new Date().toISOString().slice(0, 10);
    return db.select('time_logs',
      `user_id=eq.${window._userId}&date=eq.${today}&select=*`
    );
  },

  async add(entry) {
    return db.insert('time_logs', { ...entry, user_id: window._userId });
  },

  async remove(id) {
    return db.remove('time_logs', id);
  },
};

// ── Tasks ────────────────────────────────────────────────
const tasks = {
  async fetchAll() {
    return db.select('tasks',
      `user_id=eq.${window._userId}&select=*`
    );
  },

  async add(task) {
    return db.insert('tasks', { ...task, user_id: window._userId });
  },

  async toggle(id, done) {
    return db.update('tasks', id, {
      done,
      done_at: done ? new Date().toISOString().slice(0, 10) : null,
    });
  },

  async remove(id) {
    return db.remove('tasks', id);
  },
};
