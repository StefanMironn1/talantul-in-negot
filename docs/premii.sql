-- Registru separat de clasament. Nu stocăm numele, rezultatele sau seria telefonului.
create schema village_private;
revoke all on schema village_private from public, anon, authenticated;
grant usage on schema village_private to anon;

create table village_private.organizer (
  singleton boolean primary key default true check (singleton),
  digest bytea not null check (octet_length(digest)=32),
  salt bytea not null default extensions.gen_random_bytes(32)
);
create table village_private.tickets (
  device bytea primary key check (octet_length(device)=32),
  ticket integer not null unique check (ticket between 10000000 and 99999999),
  person bytea unique,
  handed_at timestamptz,
  check ((person is null) = (handed_at is null))
);
alter table village_private.organizer enable row level security;
alter table village_private.tickets enable row level security;
revoke all on all tables in schema village_private from public, anon, authenticated;

-- Only the opaque device receipt may reopen a player's ticket.
-- No scores, name, or stable hardware identifier are required.
create function village_private.player(p_device text, p_paid jsonb, p_earned integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k bytea;
  t village_private.tickets;
  expected jsonb;
begin
  if p_device is null or p_device !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('status','invalid');
  end if;
  k := sha256(convert_to(p_device,'UTF8'));
  select * into t from village_private.tickets where device=k;
  if not found then
    select jsonb_object_agg(i::text,5*((i-1)%8+1)+10*((i-1)/8))
      into expected from generate_series(1,24) as i;
    if p_paid is distinct from expected or coalesce(p_earned,0)<780 then
      return jsonb_build_object('status','unfinished');
    end if;
    for attempt in 1..8 loop
      -- A unique constraint arbitrates concurrent requests and number collisions.
      insert into village_private.tickets(device,ticket)
        values(k,10000000+(('x'||encode(extensions.gen_random_bytes(4),'hex'))::bit(32)::bigint % 90000000)::integer)
        on conflict do nothing;
      select * into t from village_private.tickets where device=k;
      exit when found;
    end loop;
    if t.ticket is null then raise exception 'retry'; end if;
  end if;
  return jsonb_build_object('status',case when t.handed_at is null then 'ready' else 'claimed' end,
                            'ticket',t.ticket,'date',t.handed_at);
end;
$$;

-- An organizer must verify the live screen and match the child to the same
-- entry on the local roster, even if they arrive with a different browser.
create function village_private.handover(p_auth text, p_ticket integer, p_number integer, p_confirm boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  salt_value bytea;
  who bytea;
  delivered timestamptz;
begin
  if p_auth is null or p_auth !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('status','denied');
  end if;
  select salt into salt_value from village_private.organizer
    where digest=sha256(convert_to(p_auth,'UTF8'));
  if not found then return jsonb_build_object('status','denied'); end if;
  if p_number is null or p_number not between 1 and 999999 then
    return jsonb_build_object('status','invalid');
  end if;
  who := sha256(salt_value||convert_to(p_number::text,'UTF8'));
  select handed_at into delivered from village_private.tickets where ticket=p_ticket for update;
  if not found then return jsonb_build_object('status','unknown'); end if;
  if delivered is not null then
    return jsonb_build_object('status','claimed','date',delivered);
  end if;
  if exists (select 1 from village_private.tickets where person=who) then
    return jsonb_build_object('status','duplicate');
  end if;
  if p_confirm is not true then return jsonb_build_object('status','ready'); end if;
  begin
    update village_private.tickets set person=who, handed_at=clock_timestamp()
      where ticket=p_ticket and handed_at is null returning handed_at into delivered;
    if not found then return jsonb_build_object('status','claimed'); end if;
  exception when unique_violation then
    return jsonb_build_object('status','duplicate');
  end;
  return jsonb_build_object('status','delivered','date',delivered);
end;
$$;
revoke all on all functions in schema village_private from public,anon,authenticated;
grant execute on function village_private.player(text,jsonb,integer),
  village_private.handover(text,integer,integer,boolean) to anon;

create function public.village_ticket(p_device text,p_paid jsonb,p_earned integer)
returns jsonb language sql security invoker set search_path = '' as $$
  select village_private.player(p_device,p_paid,p_earned);
$$;
create function public.village_handover(p_auth text,p_ticket integer,p_number integer,p_confirm boolean)
returns jsonb language sql security invoker set search_path = '' as $$
  select village_private.handover(p_auth,p_ticket,p_number,p_confirm);
$$;
revoke all on function public.village_ticket(text,jsonb,integer),
  public.village_handover(text,integer,integer,boolean) from public, anon, authenticated;
grant execute on function public.village_ticket(text,jsonb,integer),
  public.village_handover(text,integer,integer,boolean) to anon;
