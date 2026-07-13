import type {DownloadQueue, PauseBehavior, QueueKind, QueueRunMode, QueueRuntimeState} from "../../types/models";
import {database} from "../db/database";
import {createId} from "../utils/ids";

function parseDays(value: unknown): number[] {
    try {
        const parsed = JSON.parse(String(value));
        if (Array.isArray(parsed)) return parsed.map(Number).filter((day) => day >= 0 && day <= 6);
    } catch { /* use every day */
    }
    return [0, 1, 2, 3, 4, 5, 6];
}

function mapQueue(row: any): DownloadQueue {
    return {
        id: String(row.id),
        name: String(row.name),
        maxConcurrent: Number(row.max_concurrent),
        defaultChunkCount: Number(row.default_chunk_count),
        defaultDirectory: String(row.default_directory),
        pauseBehavior: row.pause_behavior as PauseBehavior,
        enabled: Boolean(row.enabled),
        builtIn: Boolean(row.built_in),
        scheduleEnabled: Boolean(row.schedule_enabled),
        scheduleStart: String(row.schedule_start || "00:00"),
        scheduleEnd: String(row.schedule_end || "23:59"),
        scheduleDays: parseDays(row.schedule_days),
        kind: (row.queue_kind || "ROUTINE") as QueueKind,
        runtimeState: (row.runtime_state || "READY") as QueueRuntimeState,
        runMode: (row.run_mode || null) as QueueRunMode,
        sessionStartAt: row.session_start_at === null || row.session_start_at === undefined ? null : Number(row.session_start_at),
        sessionEndAt: row.session_end_at === null || row.session_end_at === undefined ? null : Number(row.session_end_at),
        handledWindowKey: row.handled_window_key === null || row.handled_window_key === undefined ? null : String(row.handled_window_key),
        activeWindowKey: row.active_window_key === null || row.active_window_key === undefined ? null : String(row.active_window_key),
        archivedAt: row.archived_at === null || row.archived_at === undefined ? null : Number(row.archived_at),
        createdAt: Number(row.created_at),
        updatedAt: Number(row.updated_at),
    };
}

export interface QueueInput {
    name: string;
    maxConcurrent: number;
    defaultChunkCount: number;
    defaultDirectory: string;
    pauseBehavior: PauseBehavior;
    enabled: boolean;
    scheduleEnabled: boolean;
    scheduleStart: string;
    scheduleEnd: string;
    scheduleDays: number[];
    kind: QueueKind;
    sessionStartAt: number | null;
    sessionEndAt: number | null;
}

export class QueueRepository {
    ensureDefaults(): void {
        const stamp = Date.now();
        const insert = database.prepare(`
      INSERT OR IGNORE INTO queues
      (id, name, max_concurrent, default_chunk_count, default_directory, pause_behavior,
       enabled, built_in, schedule_enabled, schedule_start, schedule_end, schedule_days, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, 0, '00:00', '23:59', '[0,1,2,3,4,5,6]', ?, ?)
    `);
        insert.run("float", "Float Queue", 2, 4, "", "HOLD", 1, stamp - 2, stamp - 2);
        insert.run("main", "Main", 2, 4, "", "HOLD", 0, stamp - 1, stamp - 1);
        insert.run("bulk", "Bulk", 1, 2, "bulk", "RELEASE", 0, stamp, stamp);
        database.prepare("UPDATE queues SET built_in = 1, name = 'Float Queue' WHERE id = 'float'").run();
    }

    list(): DownloadQueue[] {
        return (database.prepare("SELECT * FROM queues ORDER BY built_in DESC, created_at, name").all() as any[]).map(mapQueue);
    }

    get(id: string): DownloadQueue | null {
        const row = database.prepare("SELECT * FROM queues WHERE id = ?").get(id);
        return row ? mapQueue(row) : null;
    }

    create(input: QueueInput): DownloadQueue {
        const id = createId();
        const stamp = Date.now();
        database.prepare(`
      INSERT INTO queues
      (id, name, max_concurrent, default_chunk_count, default_directory, pause_behavior,
       enabled, built_in, schedule_enabled, schedule_start, schedule_end, schedule_days,
       queue_kind, runtime_state, session_start_at, session_end_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 'READY', ?, ?, ?, ?)
    `).run(id, input.name, input.maxConcurrent, input.defaultChunkCount, input.defaultDirectory,
            input.pauseBehavior, input.enabled ? 1 : 0, input.scheduleEnabled ? 1 : 0,
            input.scheduleStart, input.scheduleEnd, JSON.stringify(input.scheduleDays), input.kind,
            input.sessionStartAt, input.sessionEndAt, stamp, stamp);
        return this.get(id)!;
    }

    update(id: string, input: Partial<QueueInput>, allowBuiltIn = false): DownloadQueue | null {
        const current = this.get(id);
        if (!current) return null;
        if (current.builtIn && !allowBuiltIn) throw new Error("Float Queue settings are managed from Application Settings");
        database.prepare(`
      UPDATE queues SET name = ?, max_concurrent = ?, default_chunk_count = ?,
        default_directory = ?, pause_behavior = ?, enabled = ?, schedule_enabled = ?,
        schedule_start = ?, schedule_end = ?, schedule_days = ?, queue_kind = ?,
        session_start_at = ?, session_end_at = ?, updated_at = ?
      WHERE id = ?
    `).run(
            current.builtIn ? current.name : input.name ?? current.name,
            input.maxConcurrent ?? current.maxConcurrent,
            input.defaultChunkCount ?? current.defaultChunkCount,
            input.defaultDirectory ?? current.defaultDirectory,
            input.pauseBehavior ?? current.pauseBehavior,
            (input.enabled ?? current.enabled) ? 1 : 0,
            (current.builtIn ? false : input.scheduleEnabled ?? current.scheduleEnabled) ? 1 : 0,
            input.scheduleStart ?? current.scheduleStart,
            input.scheduleEnd ?? current.scheduleEnd,
            JSON.stringify(input.scheduleDays ?? current.scheduleDays),
            input.kind ?? current.kind,
            input.sessionStartAt === undefined ? current.sessionStartAt : input.sessionStartAt,
            input.sessionEndAt === undefined ? current.sessionEndAt : input.sessionEndAt,
            Date.now(), id,
        );
        return this.get(id);
    }

    updateRuntime(id: string, input: Partial<{
        runtimeState: QueueRuntimeState;
        runMode: QueueRunMode;
        handledWindowKey: string | null;
        activeWindowKey: string | null;
        archivedAt: number | null;
        scheduleEnabled: boolean;
        sessionStartAt: number | null;
        sessionEndAt: number | null;
    }>): DownloadQueue | null {
        const current = this.get(id);
        if (!current) return null;
        database.prepare(`
      UPDATE queues SET runtime_state = ?, run_mode = ?, handled_window_key = ?,
        active_window_key = ?, archived_at = ?, schedule_enabled = ?,
        session_start_at = ?, session_end_at = ?, updated_at = ? WHERE id = ?
    `).run(
            input.runtimeState ?? current.runtimeState,
            input.runMode === undefined ? current.runMode : input.runMode,
            input.handledWindowKey === undefined ? current.handledWindowKey : input.handledWindowKey,
            input.activeWindowKey === undefined ? current.activeWindowKey : input.activeWindowKey,
            input.archivedAt === undefined ? current.archivedAt : input.archivedAt,
            (input.scheduleEnabled ?? current.scheduleEnabled) ? 1 : 0,
            input.sessionStartAt === undefined ? current.sessionStartAt : input.sessionStartAt,
            input.sessionEndAt === undefined ? current.sessionEndAt : input.sessionEndAt,
            Date.now(), id,
        );
        return this.get(id);
    }

    delete(id: string): boolean {
        const queue = this.get(id);
        if (queue?.builtIn) throw new Error("The built-in Float Queue cannot be deleted");
        const result = database.prepare("DELETE FROM queues WHERE id = ?").run(id);
        return Number(result.changes) > 0;
    }
}
