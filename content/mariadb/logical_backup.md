+++
title = "Logical backup"
weight = 1
+++

Logical backups (`mariadb-dump`) are often the fastest and safest way to recover from the most common production incidents — an accidental `DROP TABLE`, bad `UPDATE`, or single-database corruption — because you can restore **online with zero downtime** for the rest of the server. By contrast, restoring a physical backup directly requires stopping MariaDB and replacing the entire data directory (or provisioning a separate temporary server just to extract one table).

{{ <mariadb_logical_demo /> }}

| Capability | Logical (`mariadb-dump`) | Physical (`mariadb-backup`) |
| --- | --- | --- |
| Restore 1 table or 1 DB online | **Yes (zero downtime)** | No (needs full stop or temp instance) |
| Cross-version / cross-platform | **Yes** | No (same major version & arch) |
| Inspectable / diffable SQL | **Yes** | No (binary `.ibd` files) |
| Best for multi-TB full DR | Slower | **Fast** |

## Creating a logical backup

```sh
mariadb-dump -h <host> -u <user> -p \
--events \
--routines \
--triggers \
--add-drop-database \
--compress \
--hex-blob \
--opt \
--skip-comments \
--single-transaction \
--databases <database_name> > backup.sql
```

## Restoring a logical backup

```sh
mariadb -h <host> -u <user> -p < backup.sql
```

## Parallel logical backups with `mydumper` / `myloader`

For larger databases where single-threaded `mariadb-dump` is too slow, use [mydumper](https://github.com/mydumper/mydumper) (and `myloader` for restores). It dumps tables **in parallel** into separate compressed per-table files, making both backups and single-table restores dramatically faster.

### Backup with `mydumper`

```sh
mydumper \
  -h <host> -u <user> -p '<password>' \
  -B <database_name> \
  -t 4 \
  -c ZSTD \
  --events --routines --triggers \
  -o /opt/backup/mydumper_$(date +%F)
```

Key flags:
- `-t 4` — Number of parallel dump threads.
- `-c ZSTD` — Built-in Zstandard compression (also supports `GZIP`).
- `-B <database_name>` — Database to dump (omit to dump all databases).
- `-o <dir>` — Output directory containing one schema/data file per table plus `metadata` (binlog/GTID coordinates).

### Restore with `myloader`

Restore an entire database in parallel:

```sh
myloader \
  -h <host> -u <user> -p '<password>' \
  -t 4 \
  -B <database_name> \
  -d /opt/backup/mydumper_2026-01-15
```

Restore **only a single table** into an isolated staging database (`-B`) to verify before putting it back into production:

```sh
myloader \
  -h <host> -u <user> -p '<password>' \
  -t 4 \
  -s <source_db> \
  -B <staging_db> \
  -T <source_db>.<table_name> \
  -d /opt/backup/mydumper_2026-01-15
```
