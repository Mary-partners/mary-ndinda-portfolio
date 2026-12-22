-- Management Capital Lab: close outside access to the client tables.
-- Runs as one transaction: either every step lands or none does.
-- No client record is read, changed or deleted.
begin;
set local lock_timeout = '5s';

-- 1. Remove the outside roles' permissions on every existing table.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

-- 2. Switch on row level security for every table in the public schema.
--    No policies are added on purpose: with none, outside roles see no rows.
--    The platform connects as "postgres", which owns the tables and has
--    BYPASSRLS, so it is unaffected. Do not add FORCE ROW LEVEL SECURITY.
do $$
declare t record;
begin
  for t in
    select c.oid::regclass as name
    from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relkind in ('r', 'p')
      and not c.relrowsecurity
  loop
    execute format('alter table %s enable row level security', t.name);
  end loop;
end $$;

-- 3. New tables: stop granting outside roles access automatically.
alter default privileges for role postgres in schema public revoke all on tables    from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;

-- 4. New tables: switch row level security on the moment they are created.
--    Based on Supabase's documented trigger. The function lives in a private
--    schema so it is never offered through the Data API. If it cannot protect
--    a new table, creating that table fails, so a gap cannot pass unnoticed.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.rls_auto_enable()
returns event_trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare cmd record;
begin
  for cmd in
    select * from pg_event_trigger_ddl_commands()
    where command_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      and object_type in ('table', 'partitioned table')
      and schema_name = 'public'
  loop
    execute format('alter table %s enable row level security', cmd.object_identity);
  end loop;
end $$;
revoke all on function private.rls_auto_enable() from public;

drop event trigger if exists ensure_rls;
create event trigger ensure_rls on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function private.rls_auto_enable();

commit;
