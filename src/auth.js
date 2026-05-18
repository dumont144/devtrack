// ─────────────────────────────────────────────────────────
// src/auth.js  —  Login / Registo / Logout UI
// ─────────────────────────────────────────────────────────

function renderAuthScreen() {
  document.getElementById('app').innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);padding:20px">
      <div style="width:100%;max-width:360px">
        <div style="text-align:center;margin-bottom:32px">
          <div style="font-family:var(--mono);font-size:28px;color:var(--green);margin-bottom:6px">dev<span style="color:var(--text3)">/</span>track</div>
          <div style="font-size:13px;color:var(--text3)">Painel do developer freelancer</div>
        </div>

        <div style="background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:28px">
          <!-- Tabs -->
          <div style="display:flex;gap:0;margin-bottom:24px;background:var(--bg3);border-radius:8px;padding:3px">
            <button id="tab-login" onclick="authTab('login')"
              style="flex:1;padding:7px;font-size:13px;border:none;border-radius:6px;cursor:pointer;font-family:var(--sans);background:var(--bg2);color:var(--text);font-weight:500">
              Entrar
            </button>
            <button id="tab-register" onclick="authTab('register')"
              style="flex:1;padding:7px;font-size:13px;border:none;border-radius:6px;cursor:pointer;font-family:var(--sans);background:transparent;color:var(--text2)">
              Criar conta
            </button>
          </div>

          <div id="auth-form">
            <div style="margin-bottom:14px">
              <label style="font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text3);display:block;margin-bottom:5px">Email</label>
              <input id="auth-email" type="email" placeholder="developer@email.com"
                style="width:100%;background:var(--bg3);border:1px solid var(--border2);color:var(--text);border-radius:8px;padding:10px 12px;font-size:13px;font-family:var(--sans);outline:none"
                onkeydown="if(event.key==='Enter')doAuth()">
            </div>
            <div style="margin-bottom:20px">
              <label style="font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text3);display:block;margin-bottom:5px">Password</label>
              <input id="auth-pass" type="password" placeholder="••••••••"
                style="width:100%;background:var(--bg3);border:1px solid var(--border2);color:var(--text);border-radius:8px;padding:10px 12px;font-size:13px;font-family:var(--sans);outline:none"
                onkeydown="if(event.key==='Enter')doAuth()">
            </div>
            <button onclick="doAuth()"
              style="width:100%;padding:11px;background:var(--green);color:#071a0d;border:none;border-radius:8px;font-size:14px;font-weight:600;font-family:var(--sans);cursor:pointer">
              Entrar
            </button>
            <div id="auth-err" style="font-size:12px;color:var(--red);margin-top:10px;text-align:center;display:none"></div>
            <div id="auth-ok"  style="font-size:12px;color:var(--green);margin-top:10px;text-align:center;display:none"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

let _authMode = 'login';

function authTab(mode) {
  _authMode = mode;
  document.getElementById('tab-login').style.cssText    = `flex:1;padding:7px;font-size:13px;border:none;border-radius:6px;cursor:pointer;font-family:var(--sans);background:${mode==='login'?'var(--bg2)':'transparent'};color:${mode==='login'?'var(--text)':'var(--text2)'};font-weight:${mode==='login'?'500':'400'}`;
  document.getElementById('tab-register').style.cssText = `flex:1;padding:7px;font-size:13px;border:none;border-radius:6px;cursor:pointer;font-family:var(--sans);background:${mode==='register'?'var(--bg2)':'transparent'};color:${mode==='register'?'var(--text)':'var(--text2)'};font-weight:${mode==='register'?'500':'400'}`;
  document.querySelector('[onclick="doAuth()"]').textContent = mode === 'login' ? 'Entrar' : 'Criar conta';
  document.getElementById('auth-err').style.display = 'none';
  document.getElementById('auth-ok').style.display  = 'none';
}

async function doAuth() {
  const email = document.getElementById('auth-email').value.trim();
  const pass  = document.getElementById('auth-pass').value;
  const errEl = document.getElementById('auth-err');
  const okEl  = document.getElementById('auth-ok');
  const btn   = document.querySelector('[onclick="doAuth()"]');

  if (!email || !pass) { errEl.textContent = 'Preenche email e password.'; errEl.style.display = 'block'; return; }

  btn.textContent = '…'; btn.disabled = true;
  errEl.style.display = 'none'; okEl.style.display = 'none';

  try {
    if (_authMode === 'login') {
      const d = await auth.signIn(email, pass);
      window._userId = d.user?.id;
      await initApp();
    } else {
      await auth.signUp(email, pass);
      okEl.textContent = 'Conta criada! Verifica o teu email e depois entra.';
      okEl.style.display = 'block';
      authTab('login');
    }
  } catch (e) {
    errEl.textContent = e.message || 'Erro. Tenta novamente.';
    errEl.style.display = 'block';
  } finally {
    btn.textContent = _authMode === 'login' ? 'Entrar' : 'Criar conta';
    btn.disabled = false;
  }
}
