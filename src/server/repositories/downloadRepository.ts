import type {DownloadFilters} from "../../types/api";
import type {ChunkRecord, ChunkStatus, DownloadPage, DownloadRecord, DownloadStatus,} from "../../types/models";
import {database} from "../db/database";

export interface NewDownload {
    id: string;
    url: string;
    filename: string;
    directory: string;
    storageRoot: string;
    chunkCount: number;
    status: DownloadStatus;
    queueId: string;
    priority: number;
    scheduledAt: number | null;
    createdAt: number;
}

function mapDownload(row: any): DownloadRecord {
    return {
        id: String(row.id),
        url: String(row.url),
        filename: String(row.filename),
        directory: String(row.directory ?? ""),
        storageRoot: String(row.storage_root),
        totalSize: row.total_size === null ? null : Number(row.total_size),
        downloadedSize: Number(row.downloaded_size ?? 0),
        chunkCount: Number(row.chunk_count ?? 1),
        supportsRange: row.supports_range === null ? null : Boolean(row.supports_range),
        status: row.status as DownloadStatus,
        queueId: String(row.queue_id),
        queueName: row.queue_name === undefined ? undefined : String(row.queue_name),
        priority: Number(row.priority ?? 0),
        scheduledAt: row.scheduled_at === null ? null : Number(row.scheduled_at),
        errorMessage: row.error_message === null ? null : String(row.error_message),
        createdAt: Number(row.created_at),
        updatedAt: Number(row.updated_at),
        completedAt: row.completed_at === null ? null : Number(row.completed_at),
        startedAt: row.started_at === null || row.started_at === undefined ? null : Number(row.started_at),
        lastStartedAt: row.last_started_at === null || row.last_started_at === undefined ? null : Number(row.last_started_at),
        elapsedMs: Number(row.elapsed_ms ?? 0),
    };
}

function mapChunk(row: any): ChunkRecord {
    return {
        id: String(row.id),
        downloadId: String(row.download_id),
        index: Number(row.chunk_index),
        startByte: Number(row.start_byte),
        endByte: row.end_byte === null ? null : Number(row.end_byte),
        downloadedBytes: Number(row.downloaded_bytes),
        status: row.status as ChunkStatus,
    };
}

export class DownloadRepository {
    createMany(records: NewDownload[]): DownloadRecord[] {
        if (!records.length) return [];
        const insert = database.prepare(`
      INSERT INTO downloads
      (id, url, filename, directory, storage_root, total_size, downloaded_size,
       chunk_count, supports_range, status, queue_id, priority, scheduled_at,
       error_message, created_at, updated_at, completed_at)
      VALUES (?, ?, ?, ?, ?, NULL, 0, ?, NULL, ?, ?, ?, ?, NULL, ?, ?, NULL)
    `);
        database.transaction(() => {
            for (const item of records) {
                insert.run(item.id, item.url, item.filename, item.directory, item.storageRoot,
                    item.chunkCount, item.status, item.queueId, item.priority, item.scheduledAt,
                    item.createdAt, item.createdAt);
            }
            database.prepare("UPDATE statistics SET lifetime_created = lifetime_created + ? WHERE id = 1")
                .run(records.length);
        });
        return records.map((record) => this.get(record.id)!).filter(Boolean);
    }

    get(id: string, includeChunks = false): DownloadRecord | null {
        const row = database.prepare(`
      SELECT d.*, q.name AS queue_name FROM downloads d
      JOIN queues q ON q.id = d.queue_id WHERE d.id = ?
    `).get(id);
        if (!row) return null;
        const item = mapDownload(row);
        if (includeChunks) item.chunks = this.getChunks(id);
        return item;
    }

    list(filters: DownloadFilters): DownloadPage {
        const clauses: string[] = [];
        const params: Array<string | number> = [];
        if (filters.queueId) {
            clauses.push("d.queue_id = ?");
            params.push(filters.queueId);
        }
        if (filters.status && filters.status !== "ALL") {
            if (filters.status === "ACTIVE") {
                clauses.push("d.status IN ('QUEUED','DOWNLOADING','FLOATING','PAUSED','PARKED','SCHEDULED')");
            } else if (filters.status === "FINISHED") {
                clauses.push("d.status IN ('COMPLETED','ERROR')");
            } else {
                clauses.push("d.status = ?");
                params.push(filters.status);
            }
        }
        if (filters.search?.trim()) {
            clauses.push("(d.filename LIKE ? ESCAPE '\\' OR d.url LIKE ? ESCAPE '\\' OR d.directory LIKE ? ESCAPE '\\')");
            const escaped = filters.search.trim().replace(/[\\%_]/g, "\\$&");
            params.push(`%${escaped}%`, `%${escaped}%`, `%${escaped}%`);
        }
        const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
        const totalRow = database.prepare(`SELECT COUNT(*) AS total FROM downloads d ${where}`).get(...params) as any;
        const total = Number(totalRow?.total ?? 0);
        const pageSize = Math.max(10, Math.min(100, filters.pageSize));
        const pageCount = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.max(1, Math.min(filters.page, pageCount));
        const offset = (page - 1) * pageSize;
        const rows = database.prepare(`
      SELECT d.*, q.name AS queue_name FROM downloads d
      JOIN queues q ON q.id = d.queue_id
      ${where}
      ORDER BY
        CASE d.status WHEN 'DOWNLOADING' THEN 0 WHEN 'FLOATING' THEN 1 WHEN 'QUEUED' THEN 2 ELSE 3 END,
        d.priority DESC, d.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, pageSize, offset) as any[];
        return {items: rows.map(mapDownload), page, pageSize, total, pageCount};
    }

    filenameExists(storageRoot: string, directory: string, filename: string): boolean {
        return Boolean(database.prepare(`
      SELECT 1 FROM downloads WHERE storage_root = ? AND directory = ? AND filename = ? LIMIT 1
    `).get(storageRoot, directory, filename));
    }

    getChunks(downloadId: string): ChunkRecord[] {
        return (database.prepare(`
      SELECT * FROM chunks WHERE download_id = ? ORDER BY chunk_index
    `).all(downloadId) as any[]).map(mapChunk);
    }

    replaceChunks(downloadId: string, chunks: ChunkRecord[]): void {
        const insert = database.prepare(`
      INSERT INTO chunks(id, download_id, chunk_index, start_byte, end_byte, downloaded_bytes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
        database.transaction(() => {
            database.prepare("DELETE FROM chunks WHERE download_id = ?").run(downloadId);
            for (const chunk of chunks) {
                insert.run(chunk.id, chunk.downloadId, chunk.index, chunk.startByte, chunk.endByte,
                    chunk.downloadedBytes, chunk.status);
            }
            database.prepare("UPDATE downloads SET downloaded_size = 0, updated_at = ? WHERE id = ?")
                .run(Date.now(), downloadId);
        });
    }

    updateMetadata(id: string, totalSize: number | null, supportsRange: boolean, chunkCount: number): void {
        database.prepare(`
      UPDATE downloads SET total_size = ?, supports_range = ?, chunk_count = ?, updated_at = ? WHERE id = ?
    `).run(totalSize, supportsRange ? 1 : 0, chunkCount, Date.now(), id);
    }

    updateTotalSize(id: string, totalSize: number): void {
        database.prepare("UPDATE downloads SET total_size = ?, updated_at = ? WHERE id = ?")
            .run(totalSize, Date.now(), id);
    }

    claimQueued(id: string): boolean {
        const result = database.prepare(`
      UPDATE downloads SET status = 'DOWNLOADING', error_message = NULL,
        started_at = COALESCE(started_at, ?), last_started_at = ?, updated_at = ?
      WHERE id = ? AND status = 'QUEUED'
    `).run(Date.now(), Date.now(), Date.now(), id);
        return Number(result.changes) === 1;
    }

    setStatus(id: string, status: DownloadStatus, errorMessage: string | null = null): boolean {
        return database.transaction(() => {
            const current = database.prepare("SELECT status, last_started_at, elapsed_ms FROM downloads WHERE id = ?").get(id) as any;
            if (!current) return false;
            const stamp = Date.now();
            const elapsed = Number(current.elapsed_ms ?? 0) + (current.status === "DOWNLOADING" && current.last_started_at ? Math.max(0, stamp - Number(current.last_started_at)) : 0);
            const result = database.prepare(`
        UPDATE downloads SET status = ?, error_message = ?, elapsed_ms = ?,
          last_started_at = CASE WHEN ? = 'DOWNLOADING' THEN ? ELSE NULL END, updated_at = ? WHERE id = ?
      `).run(status, errorMessage, elapsed, status, stamp, stamp, id);
            return Number(result.changes) === 1;
        });
    }

    markQueued(id: string): boolean {
        const result = database.prepare(`
      UPDATE downloads SET status = 'QUEUED', scheduled_at = NULL, error_message = NULL, updated_at = ?
      WHERE id = ? AND status IN ('PARKED','PAUSED','FLOATING','ERROR','SCHEDULED','QUEUED')
    `).run(Date.now(), id);
        return Number(result.changes) === 1;
    }

    markScheduled(id: string, timestamp: number): boolean {
        const result = database.prepare(`
      UPDATE downloads SET status = 'SCHEDULED', scheduled_at = ?, error_message = NULL, updated_at = ?
      WHERE id = ? AND status NOT IN ('DOWNLOADING','COMPLETED')
    `).run(timestamp, Date.now(), id);
        return Number(result.changes) === 1;
    }

    persistChunkProgress(downloadId: string, chunkId: string, downloadedBytes: number, status: ChunkStatus): number {
        return database.transaction(() => {
            const row = database.prepare(`
        SELECT downloaded_bytes FROM chunks WHERE id = ? AND download_id = ?
      `).get(chunkId, downloadId) as any;
            if (!row) return 0;
            const previous = Number(row.downloaded_bytes);
            const next = Math.max(0, Math.floor(downloadedBytes));
            const delta = Math.max(0, next - previous);
            database.prepare("UPDATE chunks SET downloaded_bytes = ?, status = ? WHERE id = ?")
                .run(next, status, chunkId);
            if (next !== previous) {
                database.prepare(`
          UPDATE downloads SET downloaded_size = MAX(0, downloaded_size + ?), updated_at = ? WHERE id = ?
        `).run(next - previous, Date.now(), downloadId);
            }
            if (delta > 0) {
                database.prepare(`
          UPDATE statistics SET lifetime_received_bytes = lifetime_received_bytes + ? WHERE id = 1
        `).run(delta);
            }
            return delta;
        });
    }

    resetProgress(id: string): void {
        database.transaction(() => {
            database.prepare("UPDATE chunks SET downloaded_bytes = 0, status = 'PENDING' WHERE download_id = ?").run(id);
            database.prepare("UPDATE downloads SET downloaded_size = 0, updated_at = ? WHERE id = ?").run(Date.now(), id);
        });
    }

    markComplete(id: string): void {
        database.transaction(() => {
            const current = database.prepare("SELECT status, last_started_at, elapsed_ms FROM downloads WHERE id = ?").get(id) as any;
            if (!current) return;
            const stamp = Date.now();
            const elapsed = Number(current.elapsed_ms ?? 0) + (current.status === "DOWNLOADING" && current.last_started_at ? Math.max(0, stamp - Number(current.last_started_at)) : 0);
            database.prepare(`
        UPDATE downloads SET status = 'COMPLETED', error_message = NULL, completed_at = ?,
          elapsed_ms = ?, last_started_at = NULL, updated_at = ? WHERE id = ?
      `).run(stamp, elapsed, stamp, id);
            if (current.status !== "COMPLETED") {
                database.prepare("UPDATE statistics SET lifetime_completed = lifetime_completed + 1 WHERE id = 1").run();
            }
        });
    }

    markError(id: string, message: string): void {
        database.transaction(() => {
            const current = database.prepare("SELECT status, last_started_at, elapsed_ms FROM downloads WHERE id = ?").get(id) as any;
            if (!current) return;
            const stamp = Date.now();
            const elapsed = Number(current.elapsed_ms ?? 0) + (current.status === "DOWNLOADING" && current.last_started_at ? Math.max(0, stamp - Number(current.last_started_at)) : 0);
            database.prepare(`
        UPDATE downloads SET status = 'ERROR', error_message = ?, elapsed_ms = ?,
          last_started_at = NULL, updated_at = ? WHERE id = ?
      `).run(message.slice(0, 1000), elapsed, stamp, id);
            if (current.status !== "ERROR") {
                database.prepare("UPDATE statistics SET lifetime_failed = lifetime_failed + 1 WHERE id = 1").run();
            }
        });
    }

    recoverInterrupted(): DownloadRecord[] {
        const stamp = Date.now();
        database.prepare(`UPDATE downloads SET status = 'QUEUED',
      elapsed_ms = elapsed_ms + CASE WHEN last_started_at IS NOT NULL THEN MAX(0, updated_at - last_started_at) ELSE 0 END,
      last_started_at = NULL, updated_at = ? WHERE status = 'DOWNLOADING'`)
            .run(stamp);
        return this.listByStatus("QUEUED");
    }

    queueCounts(queueId: string): { pendingCount: number; activeCount: number; completedCount: number } {
        const row = database.prepare(`
      SELECT
        SUM(CASE WHEN status <> 'COMPLETED' THEN 1 ELSE 0 END) AS pending_count,
        SUM(CASE WHEN status = 'DOWNLOADING' THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count
      FROM downloads WHERE queue_id = ?
    `).get(queueId) as any;
        return {
            pendingCount: Number(row?.pending_count ?? 0),
            activeCount: Number(row?.active_count ?? 0),
            completedCount: Number(row?.completed_count ?? 0),
        };
    }

    activateQueueDownloads(queueId: string, includeParked: boolean): DownloadRecord[] {
        const statuses = includeParked
            ? "('PARKED','PAUSED','FLOATING','ERROR','SCHEDULED')"
            : "('PAUSED','FLOATING','SCHEDULED')";
        database.prepare(`
      UPDATE downloads SET status = 'QUEUED', scheduled_at = NULL, error_message = NULL, updated_at = ?
      WHERE queue_id = ? AND status IN ${statuses}
    `).run(Date.now(), queueId);
        return (database.prepare(`
      SELECT d.*, q.name AS queue_name FROM downloads d JOIN queues q ON q.id = d.queue_id
      WHERE d.queue_id = ? AND d.status = 'QUEUED' ORDER BY d.priority DESC, d.created_at ASC
    `).all(queueId) as any[]).map(mapDownload);
    }

    suspendActiveQueueDownloads(queueId: string): string[] {
        const rows = database.prepare(`SELECT id FROM downloads WHERE queue_id = ? AND status = 'DOWNLOADING'`).all(queueId) as any[];
        const stamp = Date.now();
        database.prepare(`UPDATE downloads SET status = 'QUEUED',
      elapsed_ms = elapsed_ms + CASE WHEN last_started_at IS NOT NULL THEN MAX(0, ? - last_started_at) ELSE 0 END,
      last_started_at = NULL, updated_at = ? WHERE queue_id = ? AND status = 'DOWNLOADING'`)
            .run(stamp, stamp, queueId);
        return rows.map((row) => String(row.id));
    }

    listByStatus(status: DownloadStatus): DownloadRecord[] {
        return (database.prepare(`
      SELECT d.*, q.name AS queue_name FROM downloads d JOIN queues q ON q.id = d.queue_id
      WHERE d.status = ? ORDER BY d.priority DESC, d.created_at ASC
    `).all(status) as any[]).map(mapDownload);
    }

    listDueScheduled(timestamp: number): DownloadRecord[] {
        return (database.prepare(`
      SELECT d.*, q.name AS queue_name FROM downloads d JOIN queues q ON q.id = d.queue_id
      WHERE d.status = 'SCHEDULED' AND d.scheduled_at <= ? ORDER BY d.scheduled_at ASC LIMIT 500
    `).all(timestamp) as any[]).map(mapDownload);
    }

    nextScheduledAt(): number | null {
        const row = database.prepare(`
      SELECT MIN(scheduled_at) AS next_at FROM downloads WHERE status = 'SCHEDULED'
    `).get() as any;
        return row?.next_at === null || row?.next_at === undefined ? null : Number(row.next_at);
    }

    delete(id: string): DownloadRecord | null {
        const item = this.get(id);
        if (!item) return null;
        database.prepare("DELETE FROM downloads WHERE id = ?").run(id);
        return item;
    }

    recordsForClear(scope: "completed" | "terminal" | "all"): DownloadRecord[] {
        const where = scope === "completed"
            ? "d.status = 'COMPLETED'"
            : scope === "terminal"
                ? "d.status IN ('COMPLETED','ERROR','PAUSED','PARKED')"
                : "1 = 1";
        return (database.prepare(`
      SELECT d.*, q.name AS queue_name FROM downloads d JOIN queues q ON q.id = d.queue_id WHERE ${where}
    `).all() as any[]).map(mapDownload);
    }

    deleteMany(ids: string[]): number {
        if (!ids.length) return 0;
        const remove = database.prepare("DELETE FROM downloads WHERE id = ?");
        return database.transaction(() => {
            let count = 0;
            for (const id of ids) count += Number(remove.run(id).changes);
            return count;
        });
    }
}
