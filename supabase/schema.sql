-- What the site remembers. The page holds a public key that can only call the four functions at the
-- end; the tables have row level security on and no policies, so nothing in them can be read with it.
create schema if not exists private;
create table private.salt (value text not null);
insert into private.salt select gen_random_uuid()::text || gen_random_uuid()::text;

create table public.visitors (
  id uuid primary key, visits int not null default 1, country char(2), who text,
  first_seen timestamptz not null default now(), last_seen timestamptz not null default now()
);
create table public.lights (
  id bigint generated always as identity primary key, x real not null check (x between 0 and 1), y real not null check (y between 0 and 1),
  country char(2), who text, created_at timestamptz not null default now()
);
create table public.messages (
  id bigint generated always as identity primary key, message text not null, name text, reply_to text, came_from text not null, city text,
  read boolean not null default false, who text, created_at timestamptz not null default now()
);
create index on public.visitors (who, first_seen); create index on public.lights (who, created_at); create index on public.messages (who, created_at);
alter table public.visitors enable row level security; alter table public.lights enable row level security; alter table public.messages enable row level security;
revoke all on public.visitors, public.lights, public.messages from anon, authenticated;

-- a salted fingerprint of the caller's address, only ever used to slow down spam
create function private.who() returns text language sql stable security definer set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(split_part(coalesce(h->>'cf-connecting-ip', h->>'x-forwarded-for'), ',', 1), '?') || (select value from private.salt), 'utf8')), 'hex')
  from (select nullif(current_setting('request.headers', true), '')::json as h) t $$;
create function private.land(c text) returns char(2) language sql immutable set search_path = '' as $$ select case when c ~ '^[A-Z]{2}$' then c::char(2) end $$;

create function public.site_state() returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'visitors', (select count(*) from public.visitors),
    'lights', (select count(*) from public.lights),
    'recent', (select coalesce(json_agg(json_build_object('x', x, 'y', y, 'country', country, 'at', floor(extract(epoch from created_at) * 1000)) order by id desc), '[]') from (select * from public.lights order by id desc limit 28) l)) $$;

create function public.site_visit(p_id uuid, p_country text default null) returns json language plpgsql security definer set search_path = '' as $$
declare w text := private.who();
begin
  update public.visitors set visits = visits + (case when last_seen < now() - interval '30 minutes' then 1 else 0 end), last_seen = now() where id = p_id;
  if not found and (select count(*) from public.visitors where who = w and first_seen > now() - interval '1 hour') < 80 then
    insert into public.visitors (id, country, who) values (p_id, private.land(p_country), w) on conflict do nothing;
  end if;
  return public.site_state();
end $$;

create function public.leave_light(p_x real, p_y real, p_country text default null) returns boolean language plpgsql security definer set search_path = '' as $$
declare w text := private.who();
begin
  if p_x is null or p_y is null or p_x not between 0.02 and 0.98 or p_y not between 0.02 and 0.98 then return false; end if;
  if (select count(*) from public.lights where who = w and created_at > now() - interval '1 day') >= 12 then return false; end if;
  insert into public.lights (x, y, country, who) values (p_x, p_y, private.land(p_country), w);
  return true;
end $$;

create function public.leave_message(p_message text, p_name text default null, p_reply_to text default null, p_from text default 'light', p_city text default null) returns boolean language plpgsql security definer set search_path = '' as $$
declare w text := private.who(); m text := btrim(coalesce(p_message, ''));
begin
  if length(m) < 2 or length(m) > 1000 then return false; end if;
  if (select count(*) from public.messages where who = w and created_at > now() - interval '1 day') >= 12 then return false; end if;
  if (select count(*) from public.messages where created_at > now() - interval '1 day') >= 500 then return false; end if;
  insert into public.messages (message, name, reply_to, came_from, city, who)
  values (m, nullif(left(btrim(coalesce(p_name, '')), 80), ''), nullif(left(btrim(coalesce(p_reply_to, '')), 160), ''), case when p_from = 'pitch' then 'pitch' else 'light' end, nullif(left(btrim(coalesce(p_city, '')), 80), ''), w);
  return true;
end $$;

revoke execute on function public.site_state(), public.site_visit(uuid, text), public.leave_light(real, real, text), public.leave_message(text, text, text, text, text) from public;
grant execute on function public.site_state(), public.site_visit(uuid, text), public.leave_light(real, real, text), public.leave_message(text, text, text, text, text) to anon;
revoke all on schema private from public, anon, authenticated; revoke execute on all functions in schema private from public;
