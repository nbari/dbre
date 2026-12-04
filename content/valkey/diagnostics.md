+++
title = "Diagnostics & Slowlog"
weight = 3
+++

Because Valkey processes commands on a single main thread (with optional I/O threads for network read/write), even a single slow O(N) command can spike tail latency for every connected client.

## Check slow commands (`SLOWLOG`)

Configure the slowlog threshold (in microseconds — `10000` = 10ms) in `valkey.conf`:

```ini
slowlog-log-slower-than 10000
slowlog-max-len 256
```

Read the 20 most recent slow commands:

```sh
valkey-cli SLOWLOG GET 20
```

## Latency diagnostics

Run Valkey's built-in latency analyzer and intrinsic latency test:

```sh
valkey-cli LATENCY DOCTOR
valkey-cli --intrinsic-latency 10
```

## Inspect connected clients & server health

```sh
# Overview of clients, CPU, memory, stats, and replication
valkey-cli INFO clients
valkey-cli INFO stats

# Live stats stream (1-second interval)
valkey-cli --stat -i 1

# List active client connections
valkey-cli CLIENT LIST
```

## Commands to avoid in production

- **Avoid `KEYS *`** — scans the entire keyspace in one blocking call. Use cursor-based `SCAN` instead:
  ```sh
  valkey-cli --scan --pattern "session:*" | head -n 20
  ```
- **Use `MONITOR` with caution** — streams every command processed by the server and can cut throughput significantly under high QPS.
