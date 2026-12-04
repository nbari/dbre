+++
title = "MVCC & Transactions"
weight = 2
+++

PostgreSQL implements **Multi-Version Concurrency Control (MVCC)** so readers never block writers and writers never block readers. Instead of overwriting rows in place, `UPDATE` and `DELETE` create new row versions (tuples) and mark old versions invisible to future transactions.

## How MVCC works

Every row version stores hidden system columns that determine visibility:

- **`xmin`**: Transaction ID (XID) that inserted the tuple.
- **`xmax`**: Transaction ID that deleted or updated the tuple (`0` if still live).
- **`ctid`**: Physical location `(page, offset)` of the tuple on disk.

Inspect tuple metadata on any table:

```sql
SELECT xmin, xmax, ctid, *
FROM my_table
LIMIT 5;
```

Because `UPDATE` writes a new tuple and leaves the old one behind until no active snapshot needs it, heavy update workloads generate **dead tuples** that must be reclaimed by `VACUUM`.

{{ <mvcc_demo /> }}

## Isolation levels

PostgreSQL supports three effective isolation levels (default: `READ COMMITTED`):

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Serialization Anomaly |
| --- | --- | --- | --- | --- |
| `READ COMMITTED` *(default)* | No | Possible | Possible | Possible |
| `REPEATABLE READ` | No | No | No *(in PG)* | Possible |
| `SERIALIZABLE` | No | No | No | No |

Check or set the isolation level:

```sql
SHOW default_transaction_isolation;

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;
-- queries see a consistent snapshot from the first statement
COMMIT;
```

## Long-running transactions & `idle in transaction`

A transaction left open holds back the cluster's visibility horizon (`xmin`), preventing `VACUUM` from reclaiming dead tuples across **all** tables — even tables the transaction never touched.

Find long-running or stuck transactions:

```sql
SELECT
  pid,
  usename,
  state,
  now() - xact_start AS xact_age,
  now() - state_change AS state_age,
  left(query, 100) AS query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_age DESC;
```

Protect against forgotten sessions in `postgresql.conf`:

```ini
idle_in_transaction_session_timeout = '5min'
```

## Transaction ID (XID) wraparound

PostgreSQL uses a 32-bit transaction ID counter (~4 billion XIDs, ~2 billion in the past/future). Old tuples must be **frozen** by `VACUUM` before a database's age approaches 2 billion, otherwise PostgreSQL shuts down writes to prevent data loss.

Monitor XID age per database:

```sql
SELECT
  datname,
  age(datfrozenxid) AS xid_age,
  round(100.0 * age(datfrozenxid) / 2147483647, 2) AS pct_towards_wraparound
FROM pg_database
ORDER BY xid_age DESC;
```

> Alert well before `age(datfrozenxid)` reaches `1,000,000,000` (50%) so you have plenty of time to investigate blocked autovacuum workers.
