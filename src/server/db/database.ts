import fs from "node:fs";
import path from "node:path";
import {DatabaseSync, type StatementSync} from "node:sqlite";
import {SCHEMA_VERSION, schemaSql} from "./schema";

export class Database {
    private db: DatabaseSync | null = null;

    initialize(filename: string): void {
        const resolved = path.resolve(filename);
        fs.mkdirSync(path.dirname(resolved), {recursive: true});
        this.db = new DatabaseSync(resolved);
        this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      PRAGMA temp_store = MEMORY;
    `);
        this.db.exec(schemaSql);
        this.ensureQueueColumns();
        this.ensureDownloadColumns();
        this.db.prepare("INSERT OR REPLACE INTO app_meta(key, value) VALUES('schema_version', ?)")
            .run(String(SCHEMA_VERSION));
        this.db.prepare(`INSERT OR IGNORE INTO statistics(id, started_at) VALUES(1, ?)`).run(Date.now());
    }

    private ensureQueueColumns(): void {
        if (!this.db) return;
        const columns = new Set((this.db.prepare("PRAGMA table_info(queues)").all() as any[]).map((row) => String(row.name)));
        const migrations: Array<[string, string]> = [
            ["built_in", "ALTER TABLE queues ADD COLUMN built_in INTEGER NOT NULL DEFAULT 0"],
            ["schedule_enabled", "ALTER TABLE queues ADD COLUMN schedule_enabled INTEGER NOT NULL DEFAULT 0"],
            ["schedule_start", "ALTER TABLE queues ADD COLUMN schedule_start TEXT NOT NULL DEFAULT '00:00'"],
            ["schedule_end", "ALTER TABLE queues ADD COLUMN schedule_end TEXT NOT NULL DEFAULT '23:59'"],
            ["schedule_days", "ALTER TABLE queues ADD COLUMN schedule_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]'"],
            ["queue_kind", "ALTER TABLE queues ADD COLUMN queue_kind TEXT NOT NULL DEFAULT 'ROUTINE'"],
            ["runtime_state", "ALTER TABLE queues ADD COLUMN runtime_state TEXT NOT NULL DEFAULT 'READY'"],
            ["run_mode", "ALTER TABLE queues ADD COLUMN run_mode TEXT"],
            ["session_start_at", "ALTER TABLE queues ADD COLUMN session_start_at INTEGER"],
            ["session_end_at", "ALTER TABLE queues ADD COLUMN session_end_at INTEGER"],
            ["handled_window_key", "ALTER TABLE queues ADD COLUMN handled_window_key TEXT"],
            ["active_window_key", "ALTER TABLE queues ADD COLUMN active_window_key TEXT"],
            ["archived_at", "ALTER TABLE queues ADD COLUMN archived_at INTEGER"],
        ];
        for (const [name, sql] of migrations) if (!columns.has(name)) this.db.exec(sql);
    }

    private ensureDownloadColumns(): void {
        if (!this.db) return;
        const columns = new Set((this.db.prepare("PRAGMA table_info(downloads)").all() as any[]).map((row) => String(row.name)));
        const migrations: Array<[string, string]> = [
            ["started_at", "ALTER TABLE downloads ADD COLUMN started_at INTEGER"],
            ["last_started_at", "ALTER TABLE downloads ADD COLUMN last_started_at INTEGER"],
            ["elapsed_ms", "ALTER TABLE downloads ADD COLUMN elapsed_ms INTEGER NOT NULL DEFAULT 0"],
        ];
        for (const [name, sql] of migrations) if (!columns.has(name)) this.db.exec(sql);
    }

    prepare(sql: string): StatementSync {
        if (!this.db) throw new Error("Database has not been initialized");
        return this.db.prepare(sql);
    }

    exec(sql: string): void {
        if (!this.db) throw new Error("Database has not been initialized");
        this.db.exec(sql);
    }

    transaction<T>(operation: () => T): T {
        if (!this.db) throw new Error("Database has not been initialized");
        this.db.exec("BEGIN IMMEDIATE");
        try {
            const result = operation();
            this.db.exec("COMMIT");
            return result;
        } catch (error) {
            this.db.exec("ROLLBACK");
            throw error;
        }
    }

    close(): void {
        this.db?.close();
        this.db = null;
    }
}

export const database = new Database();
