# Hands-On Database Administration with PostgreSQL

The NSCT outline requires hands-on administration of a DBMS such as Oracle, SQL Server or PostgreSQL. The concepts are common across products; PostgreSQL is used here because it is free, standards-compliant, and its administrative interface is representative of a production server ([PostgreSQL documentation](https://www.postgresql.org/docs/current/index.html)).

## Mechanics

**Installation and cluster layout.** A PostgreSQL installation has a data directory (`PGDATA`), a configuration file (`postgresql.conf`), client authentication rules (`pg_hba.conf`), and a server process that forks one backend per connection. The logical hierarchy is **cluster → database → schema → object**, with roles (users/groups) owning objects and holding privileges.

**Roles and privileges.** Create a login role for each human or application, then grant the minimum required rights. PostgreSQL roles can inherit other roles, which is how a read-only or read-write group is built.

```sql
CREATE ROLE app_readonly NOLOGIN;
GRANT CONNECT ON DATABASE appdb TO app_readonly;
GRANT USAGE ON SCHEMA public TO app_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO app_readonly;

CREATE ROLE analyst LOGIN PASSWORD '<from-secret-store>';
GRANT app_readonly TO analyst;
```

**Routine administration.**

- **Backup.** `pg_dump` produces a logical, consistent export of one database; `pg_basebackup` takes a physical copy of the whole cluster for point-in-time recovery. Logical dumps are portable but slow on large databases; physical backups are the base for PITR together with WAL archives ([PostgreSQL, Backup and Restore](https://www.postgresql.org/docs/current/backup.html)).
- **Monitoring.** `pg_stat_activity` shows active sessions and wait events; `pg_stat_replication` shows standby lag; `pg_stat_user_tables` shows sequential versus index scans and dead tuples. Logging should capture slow statements and checkpoints ([PostgreSQL, Monitoring](https://www.postgresql.org/docs/current/monitoring.html)).
- **Maintenance.** `VACUUM` reclaims dead tuples, `ANALYZE` refreshes planner statistics, and `REINDEX` rebuilds bloated indexes. Autovacuum handles the routine case, but a bulk load or mass delete needs manual attention.
- **Security.** Restrict `pg_hba.conf` to required hosts and use `scram-sha-256` authentication; enable TLS; never grant `SUPERUSER` to an application.

```bash
pg_dump -Fc -d appdb -f appdb.dump        # logical backup
pg_restore -d appdb_restore appdb.dump    # restore into a fresh database
psql -d appdb -c "SELECT pid, state, wait_event_type, query FROM pg_stat_activity;"
```

## Pitfalls

- **Testing restores never.** A backup that has not been restored is unverified. Automate a restore into a scratch database.
- **Granting through the owner role.** Applications should use a restricted role, not the table owner, because ownership bypasses most privilege checks.
- **Ignoring connection limits.** Each backend is a process; an unbounded application pool exhausts memory. Use a pooler.
- **Running `VACUUM FULL` in production.** It takes an exclusive lock; plain `VACUUM` or `pg_repack` is usually the right tool.
- **Leaving default logging.** Without slow-query and checkpoint logging, a performance incident has no evidence to analyze.

## Sources

- PostgreSQL documentation, Role Management — https://www.postgresql.org/docs/current/user-manag.html
- PostgreSQL documentation, Backup and Restore — https://www.postgresql.org/docs/current/backup.html
- PostgreSQL documentation, Monitoring Database Activity — https://www.postgresql.org/docs/current/monitoring.html