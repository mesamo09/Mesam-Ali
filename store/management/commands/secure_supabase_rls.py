from django.core.management.base import BaseCommand, CommandError
from django.db import connection

DJANGO_TABLE_PREFIXES = ('store_', 'auth_', 'django_', 'authtoken_')


def quote_ident(identifier: str) -> str:
    return '"' + identifier.replace('"', '""') + '"'


class Command(BaseCommand):
    help = (
        'Enable default-deny PostgreSQL Row Level Security (RLS) and revoke anon/authenticated '
        'Data API privileges strictly on Django-managed tables and their owned sequences.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--schema',
            default='',
            help='Target PostgreSQL schema containing Django tables (defaults to current_schema()).',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Print the SQL statements that would be executed without modifying the database.',
        )
        parser.add_argument(
            '--force',
            action='store_true',
            help='Proceed even if the current PostgreSQL role lacks rolbypassrls/rolsuper.',
        )

    def handle(self, *args, **options):
        if connection.vendor != 'postgresql':
            self.stdout.write(
                self.style.WARNING(
                    f'Database backend is {connection.vendor}; skipping PostgreSQL RLS enforcement.'
                )
            )
            return

        dry_run = bool(options.get('dry_run'))
        force = bool(options.get('force'))
        requested_schema = (options.get('schema') or '').strip()

        with connection.cursor() as cursor:
            target_schema = requested_schema or self._get_current_schema(cursor)

            if not self._role_bypasses_rls(cursor) and not force:
                raise CommandError(
                    'Current PostgreSQL role lacks BYPASSRLS/superuser privileges. '
                    'Enabling default-deny RLS without a bypass role would lock out Django itself. '
                    'Connect as the postgres/owner role or pass --force if intentional.'
                )

            django_tables = self._get_django_tables(cursor, target_schema)
            if not django_tables:
                self.stdout.write(
                    self.style.WARNING(
                        f'No Django-managed tables found in schema "{target_schema}". Nothing to secure.'
                    )
                )
                return

            owned_sequences = self._get_owned_sequences(cursor, target_schema, django_tables)
            api_roles = self._get_existing_api_roles(cursor)

            statements = self._build_statements(
                target_schema=target_schema,
                tables=django_tables,
                sequences=owned_sequences,
                api_roles=api_roles,
            )

            if dry_run:
                self.stdout.write(
                    f'-- Dry run for schema "{target_schema}" '
                    f'({len(django_tables)} tables, {len(owned_sequences)} owned sequences)'
                )
                for stmt in statements:
                    self.stdout.write(stmt)
                return

            for stmt in statements:
                cursor.execute(stmt)

        self.stdout.write(
            self.style.SUCCESS(
                f'Secured {len(django_tables)} Django tables and {len(owned_sequences)} owned sequences '
                f'in schema "{target_schema}" against Supabase Data API access.'
            )
        )

    def _get_current_schema(self, cursor) -> str:
        cursor.execute('SELECT current_schema();')
        row = cursor.fetchone()
        return (row[0] if row and row[0] else 'public')

    def _role_bypasses_rls(self, cursor) -> bool:
        cursor.execute(
            'SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;'
        )
        row = cursor.fetchone()
        return bool(row and (row[0] or row[1]))

    def _get_django_tables(self, cursor, schema: str) -> list[str]:
        cursor.execute(
            """
            SELECT tablename
            FROM pg_tables
            WHERE schemaname = %s
              AND (
                tablename LIKE 'store\\_%%' ESCAPE '\\'
                OR tablename LIKE 'auth\\_%%' ESCAPE '\\'
                OR tablename LIKE 'django\\_%%' ESCAPE '\\'
                OR tablename LIKE 'authtoken\\_%%' ESCAPE '\\'
              )
            ORDER BY tablename;
            """,
            [schema],
        )
        rows = [row[0] for row in cursor.fetchall()]
        return [name for name in rows if name.startswith(DJANGO_TABLE_PREFIXES)]

    def _get_owned_sequences(self, cursor, schema: str, tables: list[str]) -> list[tuple[str, str]]:
        if not tables:
            return []
        cursor.execute(
            """
            SELECT DISTINCT ns_seq.nspname AS seq_schema, seq.relname AS seq_name
            FROM pg_class seq
            JOIN pg_namespace ns_seq ON ns_seq.oid = seq.relnamespace
            JOIN pg_depend d ON d.objid = seq.oid AND d.deptype IN ('a', 'i')
            JOIN pg_class tbl ON tbl.oid = d.refobjid
            JOIN pg_namespace ns_tbl ON ns_tbl.oid = tbl.relnamespace
            WHERE seq.relkind = 'S'
              AND ns_tbl.nspname = %s
              AND tbl.relname = ANY(%s)
            ORDER BY ns_seq.nspname, seq.relname;
            """,
            [schema, tables],
        )
        return [(row[0], row[1]) for row in cursor.fetchall()]

    def _get_existing_api_roles(self, cursor) -> list[str]:
        cursor.execute(
            "SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') ORDER BY rolname;"
        )
        return [row[0] for row in cursor.fetchall()]

    def _build_statements(
        self,
        target_schema: str,
        tables: list[str],
        sequences: list[tuple[str, str]],
        api_roles: list[str],
    ) -> list[str]:
        statements: list[str] = []
        q_schema = quote_ident(target_schema)
        roles_sql = ', '.join(quote_ident(role) for role in api_roles)

        for table in tables:
            q_table = f'{q_schema}.{quote_ident(table)}'
            statements.append(f'ALTER TABLE {q_table} ENABLE ROW LEVEL SECURITY;')
            if roles_sql:
                statements.append(f'REVOKE ALL ON TABLE {q_table} FROM {roles_sql};')

        if roles_sql:
            for seq_schema, seq_name in sequences:
                q_seq = f'{quote_ident(seq_schema)}.{quote_ident(seq_name)}'
                statements.append(f'REVOKE ALL ON SEQUENCE {q_seq} FROM {roles_sql};')

        return statements
