-- Reads settings only, never client records. Safe to run at any time.
-- Healthy result: every "problem" count is 0 and app_role_unaffected is true.
select
  (select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r','p'))            as tables_total,
  (select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r','p')
      and not relrowsecurity)                                                        as problem_tables_without_rls,
  (select count(*) from pg_class c cross join (values ('anon'),('authenticated')) r(n)
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p','v','m','f')
      and has_table_privilege(r.n, c.oid,
          'select, insert, update, delete, truncate, references, trigger'))          as problem_outside_grants,
  (select count(*) from pg_default_acl d, aclexplode(d.defaclacl) a
    where d.defaclnamespace = 'public'::regnamespace
      and pg_get_userbyid(d.defaclrole) = 'postgres'
      and a.grantee in ('anon'::regrole, 'authenticated'::regrole))                  as problem_default_grants,
  (select count(*) = 1 from pg_event_trigger
    where evtname = 'ensure_rls' and evtenabled <> 'D')                              as new_table_guard_on,
  (select rolbypassrls from pg_roles where rolname = 'postgres')                     as app_role_unaffected;
