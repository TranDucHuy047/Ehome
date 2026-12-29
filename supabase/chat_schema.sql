-- =============================================================================
-- E-HOME LIVE CHAT SCHEMA (Authenticated Customer <-> Admin Real-Time Chatbox)
-- Run this entire script in Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Tables
create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  visitor_token text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  visitor_name text not null default 'Khách hàng',
  visitor_phone text not null default '',
  room_code text not null default '',
  last_message text not null default '',
  last_sender text not null default 'visitor' check (last_sender in ('visitor', 'admin')),
  unread_by_admin integer not null default 0,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  sender_role text not null check (sender_role in ('visitor', 'admin')),
  sender_name text not null default '',
  content text not null check (char_length(content) > 0 and char_length(content) <= 2000),
  created_at timestamptz not null default timezone('utc'::text, now())
);

-- 2. Indexes
create index if not exists idx_chat_conversations_updated_at
  on public.chat_conversations (updated_at desc);

create index if not exists idx_chat_conversations_user_id
  on public.chat_conversations (user_id);

create index if not exists idx_chat_messages_conv_created
  on public.chat_messages (conversation_id, created_at asc);

-- 3. Auto-update updated_at trigger
drop trigger if exists trg_chat_conversations_updated_at on public.chat_conversations;
create trigger trg_chat_conversations_updated_at
  before update on public.chat_conversations
  for each row execute function public.handle_updated_at();

-- 4. Grants & strict RLS (only Admin has direct table access; logged-in customers use auth.uid()-checked RPCs)
grant select, insert, update, delete on public.chat_conversations to authenticated, service_role;
grant select, insert, update, delete on public.chat_messages to authenticated, service_role;

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "Admins full access chat conversations" on public.chat_conversations;
create policy "Admins full access chat conversations"
  on public.chat_conversations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access chat messages" on public.chat_messages;
create policy "Admins full access chat messages"
  on public.chat_messages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Secure authenticated RPC functions (customers MUST be logged in to chat)

create or replace function public.chat_start_or_get(
  p_visitor_token text,
  p_visitor_name text default '',
  p_visitor_phone text default '',
  p_room_code text default ''
)
returns public.chat_conversations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.chat_conversations;
  v_token text;
  v_clean_name text := left(trim(coalesce(p_visitor_name, '')), 80);
  v_clean_phone text := left(trim(coalesce(p_visitor_phone, '')), 20);
  v_clean_room text := left(trim(coalesce(p_room_code, '')), 30);
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_token := 'user_' || v_uid::text;

  select * into v_conv
  from public.chat_conversations
  where user_id = v_uid
     or visitor_token = v_token
  order by updated_at desc
  limit 1;

  if found then
    update public.chat_conversations
    set
      user_id = v_uid,
      visitor_name = case when v_clean_name <> '' then v_clean_name else visitor_name end,
      visitor_phone = case when v_clean_phone <> '' then v_clean_phone else visitor_phone end,
      room_code = case when v_clean_room <> '' then v_clean_room else room_code end
    where id = v_conv.id
    returning * into v_conv;
    return v_conv;
  end if;

  insert into public.chat_conversations (
    visitor_token,
    user_id,
    visitor_name,
    visitor_phone,
    room_code
  )
  values (
    v_token,
    v_uid,
    case when v_clean_name <> '' then v_clean_name else 'Khách hàng' end,
    v_clean_phone,
    v_clean_room
  )
  returning * into v_conv;

  return v_conv;
end;
$$;

create or replace function public.chat_get_messages(
  p_conversation_id uuid,
  p_visitor_token text
)
returns setof public.chat_messages
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_allowed boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if public.is_admin() then
    v_allowed := true;
  else
    select exists (
      select 1
      from public.chat_conversations
      where id = p_conversation_id
        and user_id = v_uid
    ) into v_allowed;
  end if;

  if not v_allowed then
    raise exception 'Unauthorized conversation access';
  end if;

  return query
  select *
  from public.chat_messages
  where conversation_id = p_conversation_id
  order by created_at asc
  limit 200;
end;
$$;

create or replace function public.chat_send_visitor_message(
  p_conversation_id uuid,
  p_visitor_token text,
  p_content text,
  p_visitor_name text default '',
  p_visitor_phone text default ''
)
returns public.chat_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.chat_conversations;
  v_msg public.chat_messages;
  v_clean_content text := left(trim(coalesce(p_content, '')), 2000);
  v_clean_name text := left(trim(coalesce(p_visitor_name, '')), 80);
  v_clean_phone text := left(trim(coalesce(p_visitor_phone, '')), 20);
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if v_clean_content = '' then
    raise exception 'Message content is required';
  end if;

  select * into v_conv
  from public.chat_conversations
  where id = p_conversation_id
    and user_id = v_uid;

  if not found then
    raise exception 'Unauthorized conversation access';
  end if;

  if v_clean_name <> '' or v_clean_phone <> '' then
    update public.chat_conversations
    set
      visitor_name = case when v_clean_name <> '' then v_clean_name else visitor_name end,
      visitor_phone = case when v_clean_phone <> '' then v_clean_phone else visitor_phone end
    where id = v_conv.id
    returning * into v_conv;
  end if;

  insert into public.chat_messages (
    conversation_id,
    sender_role,
    sender_name,
    content
  )
  values (
    v_conv.id,
    'visitor',
    v_conv.visitor_name,
    v_clean_content
  )
  returning * into v_msg;

  update public.chat_conversations
  set
    last_message = left(v_clean_content, 160),
    last_sender = 'visitor',
    unread_by_admin = unread_by_admin + 1,
    updated_at = timezone('utc'::text, now())
  where id = v_conv.id;

  return v_msg;
end;
$$;

-- Only logged-in users can execute chat RPCs (block anonymous access completely)
revoke execute on function public.chat_start_or_get(text, text, text, text) from anon;
revoke execute on function public.chat_get_messages(uuid, text) from anon;
revoke execute on function public.chat_send_visitor_message(uuid, text, text, text, text) from anon;

grant execute on function public.chat_start_or_get(text, text, text, text) to authenticated;
grant execute on function public.chat_get_messages(uuid, text) to authenticated;
grant execute on function public.chat_send_visitor_message(uuid, text, text, text, text) to authenticated;

-- 6. Enable Realtime publication safely
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_conversations'
  ) then
    alter publication supabase_realtime add table public.chat_conversations;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
exception when undefined_object then
  null;
end $$;
