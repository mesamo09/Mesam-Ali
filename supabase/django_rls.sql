-- ==============================================================================
-- MESAM ENTERPRISES - SUPABASE RLS LOCKDOWN FOR DJANGO-MANAGED TABLES
-- ==============================================================================
-- Purpose:
--   Django migrations create store_*, auth_*, and django_* tables in PostgreSQL.
--   Enabling Row Level Security (RLS) with zero permissive policies enforces
--   default-deny against Supabase PostgREST Data API (anon / authenticated),
--   while Django's server-side PostgreSQL connection retains full access.
--
-- Safety guarantees:
--   - Idempotent: safe to run repeatedly.
--   - Scoped strictly to Django-managed tables (store_*, auth_*, django_*, authtoken_*).
--   - Revokes sequence privileges ONLY on sequences owned by those Django tables
--     (via pg_depend), leaving unrelated Supabase/client sequences untouched.
--   - Never touches auth.users, public.profiles, or other Supabase client tables.
-- ==============================================================================

DO $$
DECLARE
  target_schema TEXT := COALESCE(NULLIF(current_schema(), ''), 'public');
  tbl_record RECORD;
  seq_record RECORD;
  has_anon BOOLEAN;
  has_authenticated BOOLEAN;
  role_list TEXT := '';
BEGIN
  SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') INTO has_anon;
  SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') INTO has_authenticated;

  IF has_anon AND has_authenticated THEN
    role_list := 'anon, authenticated';
  ELSIF has_anon THEN
    role_list := 'anon';
  ELSIF has_authenticated THEN
    role_list := 'authenticated';
  END IF;

  -- 1. Enable default-deny RLS and revoke table privileges on Django tables only
  FOR tbl_record IN
    SELECT schemaname, tablename
    FROM pg_tables
    WHERE schemaname = target_schema
      AND (
        tablename LIKE 'store\_%' ESCAPE '\'
        OR tablename LIKE 'auth\_%' ESCAPE '\'
        OR tablename LIKE 'django\_%' ESCAPE '\'
        OR tablename LIKE 'authtoken\_%' ESCAPE '\'
      )
    ORDER BY tablename
  LOOP
    EXECUTE format(
      'ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY',
      tbl_record.schemaname,
      tbl_record.tablename
    );

    IF role_list <> '' THEN
      EXECUTE format(
        'REVOKE ALL ON TABLE %I.%I FROM %s',
        tbl_record.schemaname,
        tbl_record.tablename,
        role_list
      );
    END IF;
  END LOOP;

  -- 2. Revoke privileges ONLY on sequences owned by Django-managed tables
  IF role_list <> '' THEN
    FOR seq_record IN
      SELECT DISTINCT ns_seq.nspname AS seq_schema, seq.relname AS seq_name
      FROM pg_class seq
      JOIN pg_namespace ns_seq ON ns_seq.oid = seq.relnamespace
      JOIN pg_depend d ON d.objid = seq.oid AND d.deptype IN ('a', 'i')
      JOIN pg_class tbl ON tbl.oid = d.refobjid
      JOIN pg_namespace ns_tbl ON ns_tbl.oid = tbl.relnamespace
      WHERE seq.relkind = 'S'
        AND ns_tbl.nspname = target_schema
        AND (
          tbl.relname LIKE 'store\_%' ESCAPE '\'
          OR tbl.relname LIKE 'auth\_%' ESCAPE '\'
          OR tbl.relname LIKE 'django\_%' ESCAPE '\'
          OR tbl.relname LIKE 'authtoken\_%' ESCAPE '\'
        )
      ORDER BY ns_seq.nspname, seq.relname
    LOOP
      EXECUTE format(
        'REVOKE ALL ON SEQUENCE %I.%I FROM %s',
        seq_record.seq_schema,
        seq_record.seq_name,
        role_list
      );
    END LOOP;
  END IF;
END $$;
