# DevTracker 🧑‍💻

Painel pessoal para freelancers/developers — registo de horas, tarefas diárias e relatórios semanais com localização GPS.

## Stack

- **Frontend:** HTML + CSS + Vanilla JS (zero dependências de build)
- **Backend / Auth / DB:** [Supabase](https://supabase.com)
- **Deploy:** [Netlify](https://netlify.com)

## Funcionalidades

- ⏱ Registo de ponto manual (entrada + saída com cálculo automático)
- 📍 Localização GPS em tempo real com nome da zona
- ✅ Tarefas diárias por projeto com filtros
- 📊 Relatório semanal com gráficos de barras
- 📄 Exportar relatório como `.txt`
- 🔐 Autenticação com email/password via Supabase Auth
- ☁️ Dados na nuvem — acessível em qualquer dispositivo
- 📱 100% responsivo — mobile e desktop

## Estrutura

```
devtracker/
├── index.html          # App completo (SPA)
├── src/
│   ├── supabase.js     # Cliente Supabase + helpers de BD
│   ├── auth.js         # Login / registo / logout
│   ├── ponto.js        # Registo de horas + GPS
│   ├── tarefas.js      # Gestão de tarefas
│   ├── relatorio.js    # Relatório semanal + export
│   └── app.js          # Init, navegação, relógio
├── public/
│   └── manifest.json   # PWA manifest
├── netlify.toml        # Config deploy Netlify
└── .env.example        # Variáveis de ambiente (exemplo)
```

## Setup

### 1. Supabase — cria o teu projeto

No [Supabase Dashboard](https://supabase.com/dashboard), cria um projeto e executa o seguinte SQL:

```sql
-- time_logs
create table public.time_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete cascade,
  date       date not null,
  start_time time not null,
  end_time   time not null,
  project    text not null,
  note       text,
  lat        double precision,
  lon        double precision,
  place      text,
  created_at timestamptz default now()
);
alter table public.time_logs enable row level security;
create policy "own" on public.time_logs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- tasks
create table public.tasks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete cascade,
  text       text not null,
  project    text not null,
  done       boolean default false,
  created_at date default current_date,
  done_at    date
);
alter table public.tasks enable row level security;
create policy "own" on public.tasks for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

### 2. Variáveis de ambiente

Copia `.env.example` para `.env` e preenche com os valores do teu projeto Supabase:

```
SUPABASE_URL=https://SEU_PROJECT_ID.supabase.co
SUPABASE_ANON_KEY=sua_anon_key_aqui
```

Encontras estes valores em: **Supabase Dashboard → Project Settings → API**

> ⚠️ Nunca commites o ficheiro `.env` — está no `.gitignore`

### 3. Configura as chaves em `src/supabase.js`

```js
const SUPABASE_URL = 'https://SEU_PROJECT_ID.supabase.co';
const SUPABASE_KEY = 'sua_anon_key_aqui';
```

### 4. Deploy no Netlify

**Opção A — Drag & drop (mais simples):**
1. Vai a [app.netlify.com](https://app.netlify.com)
2. Arrasta a pasta `devtracker/` para a área de deploy
3. Pronto ✅

**Opção B — GitHub CI/CD (automático):**
1. Push do repo para GitHub
2. No Netlify: "Import from Git" → liga ao repo
3. Build command: *(vazio)*
4. Publish directory: `.`
5. Adiciona as env vars no Netlify Dashboard → Site Settings → Environment Variables
6. Cada push → deploy automático ✅

## Projetos configurados

- LisbonFleet
- CliqueReserve
- AURA
- Pessoal
- Outros

*(Editável em `src/app.js` na constante `PROJECTS`)*
