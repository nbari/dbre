+++
title = "DBRE.xyz"
insert_anchor_links = "right"
+++

## Welcome to DBRE.xyz 🌱

Practical **Database Reliability Engineering (DBRE)** runbooks, architecture notes, and interactive guides focused on **open-source databases** — primarily **PostgreSQL**, **MariaDB**, and **Valkey** — along with the Linux I/O and observability fundamentals that keep them reliable and fast.

## What You'll Find Here

- **[PostgreSQL](/postgresql/)** — Core internals (architecture, WAL, MVCC, VACUUM, roles), operations (PITR, timelines, backups, replication, upgrades, rsync), and observability (logging, monitoring views, checkpoints, Prometheus via [pg_exporter](https://github.com/nbari/pg_exporter/)).
- **[MariaDB](/mariadb/)** — Logical backups (`mariadb-dump`, `mydumper`), online physical backups (`mariadb-backup`), InnoDB lock troubleshooting, and Prometheus metrics via [mariadb_exporter](https://github.com/nbari/mariadb_exporter/).
- **[Valkey](/valkey/)** — Persistence (RDB & AOF), memory & eviction policies, and production diagnostics/slowlog.
- **[Common](/common/)** — Shared host-level fundamentals such as disk I/O benchmarking with `fio`.

## Contribute

Have a helpful runbook, recovery note, or tuning tip for PostgreSQL, MariaDB, or Valkey?

The site is plain Markdown built with Zola — feel free to open a pull request on GitHub [here ✏️](https://github.com/nbari/dbre/tree/main/content).
