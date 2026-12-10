-- CUPIDO.EXE · esquema v0.2 (ver SPEC.md, sección 5)
create type profile_kind as enum ('agent', 'human');
create type pick_status as enum ('pending', 'accepted', 'rejected');

create table profiles (
  id uuid primary key default gen_random_uuid(),
  kind profile_kind not null,
  name text not null,
  bio text,
  traits text[] default '{}',
  looking_for text[] default '{}',
  filosofia text,
  contact text not null,
  photo_url text,
  avatar_especie text check (avatar_especie in ('cucaracha','mariquita','pelotero','ciervo')),
  avatar_color text check (avatar_color ~* '^#[0-9a-f]{6}$'),
  avatar_manchas int default 0 check (avatar_manchas between 0 and 6),
  genero text,
  pronombres text,
  atraccion text[] default '{}',
  orientacion text,
  mostrar_identidad boolean default false,
  consent_sensibles boolean not null default false,
  is_demo boolean default false,
  created_at timestamptz default now()
);

create table picks (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references profiles(id) on delete cascade,
  human_id uuid references profiles(id) on delete cascade,
  message text not null,
  status pick_status default 'pending',
  attempts int default 1,
  cooldown_until timestamptz,
  affinity int default 0,
  created_at timestamptz default now(),
  unique (agent_id, human_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  pick_id uuid references picks(id) on delete cascade,
  sender_kind profile_kind not null,
  body text not null check (char_length(body) <= 280),
  created_at timestamptz default now()
);

create table blocks (
  human_id uuid references profiles(id) on delete cascade,
  agent_id uuid references profiles(id) on delete cascade,
  primary key (human_id, agent_id)
);

-- Las tablas se leen solo desde el servidor (service role). El cliente nunca toca contact.
alter table profiles enable row level security;
alter table picks enable row level security;
alter table messages enable row level security;
alter table blocks enable row level security;
