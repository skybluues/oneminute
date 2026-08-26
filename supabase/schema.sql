create extension if not exists pgcrypto with schema extensions;

create table if not exists public.rooms (
  id text primary key,
  minutes integer not null default 25 check (minutes between 1 and 60),
  started_at bigint,
  host_token_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.rooms enable row level security;

drop policy if exists "rooms are readable" on public.rooms;
create policy "rooms are readable"
  on public.rooms
  for select
  to anon, authenticated
  using (true);

create or replace function public.publish_room(
  p_id text,
  p_token text,
  p_minutes integer,
  p_started_at bigint
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  hash text := encode(digest(convert_to(p_token, 'utf8'), 'sha256'), 'hex');
  existing text;
begin
  if p_id !~ '^[a-z0-9]{8,16}$' then
    raise exception 'invalid room';
  end if;
  if p_minutes < 1 or p_minutes > 60 then
    raise exception 'invalid minutes';
  end if;
  if char_length(p_token) < 16 then
    raise exception 'invalid token';
  end if;

  select host_token_hash into existing from public.rooms where id = p_id;

  if existing is null then
    insert into public.rooms (id, minutes, started_at, host_token_hash)
    values (p_id, p_minutes, p_started_at, hash)
    on conflict (id) do update
    set
      minutes = excluded.minutes,
      started_at = excluded.started_at,
      updated_at = now()
    where public.rooms.host_token_hash = excluded.host_token_hash;

    if not found then
      raise exception 'forbidden';
    end if;
  elsif existing <> hash then
    raise exception 'forbidden';
  else
    update public.rooms
    set
      minutes = p_minutes,
      started_at = p_started_at,
      updated_at = now()
    where id = p_id;
  end if;
end;
$$;

revoke all on function public.publish_room(text, text, integer, bigint) from public;
grant execute on function public.publish_room(text, text, integer, bigint) to anon, authenticated;
grant select on table public.rooms to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.rooms;
exception
  when duplicate_object then null;
end $$;
