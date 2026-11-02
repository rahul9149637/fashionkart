# FashionKart Persistent Storage Architecture & Production Runbook

## 1. Current Storage Architecture: Embedded SQLite (WAL Mode)

FashionKart uses Node.js native embedded SQLite (`node:sqlite.DatabaseSync`) with a fully normalized relational schema, transactional integrity, and foreign key enforcement.

### Active PRAGMAs & Engine Settings
| PRAGMA | Configured Value | Purpose |
| :--- | :--- | :--- |
| `foreign_keys` | `ON` | Enforces relational integrity across orders, variants, items, payments |
| `journal_mode` | `WAL` (Write-Ahead Logging) | Non-blocking reads during writes; ultra-fast append writes |
| `synchronous` | `NORMAL` | Recommended for WAL; guarantees ACID durability across power loss without sync overhead |
| `busy_timeout` | `5000` ms | Automatically waits if another write transaction is finishing before throwing `SQLITE_BUSY` |
| `temp_store` | `MEMORY` | Keeps temp tables and sorting indices in memory |

---

## 2. Production Deployment & Volume Configuration

SQLite requires direct filesystem access. In containerized or serverless hosting environments (e.g. Railway, Render, Fly.io, Docker), SQLite databases stored in ephemeral container layers will be wiped on redeploy. **A persistent storage volume MUST be attached.**

### A. Railway Deployment
1. Go to your FashionKart service on Railway -> **Settings** -> **Volumes**.
2. Click **Add Volume**.
3. Set **Mount Path**: `/app/data` (matching `process.env.DATABASE_PATH || './data/fashionkart.sqlite'`).
4. Set Size: `5 GB` (sufficient for ~500,000 orders and logs).
5. Set Environment Variable:
   ```env
   DATABASE_PATH=/app/data/fashionkart.sqlite
   ```

### B. Render Deployment
1. In `render.yaml` or Render Dashboard -> **Disks**:
   - **Name**: `fashionkart-data`
   - **Mount Path**: `/var/data`
   - **Size**: `10 GB`
2. Environment Variable:
   ```env
   DATABASE_PATH=/var/data/fashionkart.sqlite
   ```

### C. Docker Compose / Dedicated VM
Mount host directory to container data directory:
```yaml
services:
  web:
    image: fashionkart:latest
    volumes:
      - /opt/fashionkart/data:/app/data
    environment:
      - DATABASE_PATH=/app/data/fashionkart.sqlite
```

---

## 3. Backup & Disaster Recovery Strategy

SQLite databases in WAL mode cannot simply be copied using raw `cp` commands while running because uncommitted frames in `fashionkart.sqlite-wal` would result in a corrupted or inconsistent snapshot.

FashionKart includes an automated atomic backup utility (`scripts/backup-db.mjs`) that utilizes SQLite's **`VACUUM INTO '<destination>'`** engine command.

### How `VACUUM INTO` Works
- SQLite locks the database briefly in shared read mode, flushes write-ahead log pages, and streams a clean, defragmented, standalone `.sqlite` file to the backup destination.
- Reads and writes continue uninterrupted.
- Integrity is verified immediately with `PRAGMA integrity_check;`.

### Backup Commands
- Run manual backup:
  ```bash
  node scripts/backup-db.mjs
  ```
- Backup output directory: `data/backups/`
- Backup file format: `fashionkart-backup-YYYY-MM-DDTHH-mm-ss.sqlite`
- Automatic retention: Keeps last 7 rolling snapshots by default (configurable via `MAX_BACKUPS`).

### Recovery Point Objective (RPO) & Recovery Time Objective (RTO)
- **RPO**: 6 hours (with automated 4x daily cron running `backup-db.mjs`). Point-of-failure transactions between backups can be replayed from Razorpay webhook audit logs.
- **RTO**: < 60 seconds (switching database pointer or running `node scripts/restore-db.mjs <backup-file>`).

---

## 4. PostgreSQL Migration Criteria

While SQLite in WAL mode easily handles **tens of thousands of daily visitors** and **hundreds of thousands of products**, architectural evolution requires clear triggers for migrating to PostgreSQL.

### When to KEEP SQLite
- Single-instance or vertical scaling (up to 32 vCPUs / 64GB RAM).
- Write volume < 50 write transactions per second (e.g., checkout creations, stock decrements).
- Minimal infrastructure overhead: zero extra daemon processes, zero network latency between app and DB.

### Triggers to MIGRATE to PostgreSQL
Migrate to managed PostgreSQL (e.g., Supabase, AWS RDS Aurora, Neon) when **ANY** of the following conditions are met:
1. **Horizontal Container Autoscaling**: Multiple web instances running behind a round-robin load balancer that need simultaneous concurrent write access to the same database.
2. **High Write Concurrency**: Peak checkout write throughput exceeds 50–100 simultaneous concurrent writes per second, leading to `SQLITE_BUSY` retries.
3. **Multi-Region Active-Active**: When low-latency writes are required across multiple geographical regions.
4. **Data Warehouse Streaming**: When real-time CDC (Change Data Capture) via Debezium/Kafka or native logical replication is required for analytics.

### Migration Path
The FashionKart database layer (`server/db.ts`) isolates all SQL queries into dedicated repository methods (`saveOrder`, `queryProducts`, `processOrderRefund`, etc.). Migrating to PostgreSQL will only require swapping `node:sqlite` connection handles with `pg` or `postgres` pool and adjusting standard SQL dialetical nuances (e.g. `TIMESTAMPTZ` and `SERIAL`).
