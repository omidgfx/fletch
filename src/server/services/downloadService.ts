import fs from "node:fs";
import type {FileHandle} from "node:fs/promises";
import type {ChunkRecord, DownloadRecord, ProgressPayload} from "../../types/models";
import {DownloadRepository} from "../repositories/downloadRepository";
import {errorMessage} from "../utils/errors";
import {createId} from "../utils/ids";
import {outputPaths} from "../utils/paths";
import {RealtimeHub} from "./realtimeHub";
import {SettingsService} from "./settingsService";

interface MemoryChunk {
    id: string;
    index: number;
    start: number;
    end: number | null;
    downloaded: number;
    persisted: number;
    lastPersistAt: number;
}

interface ActiveDownload {
    controller: AbortController;
    reason: "pause" | "delete" | "shutdown" | null;
    item: DownloadRecord;
    chunks: Map<string, MemoryChunk>;
    tempPath: string;
    finalPath: string;
    lastEventAt: number;
    lastSpeedAt: number;
    lastSpeedBytes: number;
    speed: number;
    settled: Promise<void>;
    resolveSettled: () => void;
}

interface ProbeResult {
    totalSize: number | null;
    supportsRange: boolean
}

export class DownloadService {
    private readonly active = new Map<string, ActiveDownload>();

    constructor(
        private readonly downloads: DownloadRepository,
        private readonly hub: RealtimeHub,
        private readonly settings: SettingsService,
    ) {
    }

    activeCount(): number {
        return this.active.size;
    }

    isActive(id: string): boolean {
        return this.active.has(id);
    }

    async start(id: string): Promise<void> {
        const initial = this.downloads.get(id);
        if (!initial || !this.downloads.claimQueued(id)) return;
        const claimed = this.downloads.get(id)!;
        const paths = outputPaths(claimed);
        let resolveSettled!: () => void;
        const settled = new Promise<void>((resolve) => {
            resolveSettled = resolve;
        });
        const state: ActiveDownload = {
            controller: new AbortController(), reason: null, item: claimed, chunks: new Map(),
            tempPath: paths.tempPath, finalPath: paths.finalPath,
            lastEventAt: 0, lastSpeedAt: Date.now(), lastSpeedBytes: claimed.downloadedSize, speed: 0,
            settled, resolveSettled,
        };
        this.active.set(id, state);
        this.hub.publish("download-state", {id, status: "DOWNLOADING"});

        try {
            await fs.promises.mkdir(paths.directoryPath, {recursive: true});
            let item = claimed;
            let chunks = this.downloads.getChunks(id);

            if (item.supportsRange === null || (item.totalSize === null && chunks.length === 0)) {
                const probe = await this.probe(item.url, state.controller.signal);
                const effectiveChunks = probe.supportsRange && probe.totalSize
                    ? Math.max(1, Math.min(16, item.chunkCount))
                    : 1;
                this.downloads.updateMetadata(id, probe.totalSize, probe.supportsRange, effectiveChunks);
                item = this.downloads.get(id)!;
            }

            if (!chunks.length) {
                chunks = this.createChunks(item);
                this.downloads.replaceChunks(id, chunks);
                item = this.downloads.get(id)!;
            } else if (!item.supportsRange && (chunks.length !== 1 || chunks.some((chunk) => chunk.downloadedBytes > 0))) {
                // A server without range support cannot safely resume. Restart the local file,
                // while lifetime received-byte statistics remain intact.
                chunks = this.createChunks({...item, chunkCount: 1, downloadedSize: 0});
                this.downloads.replaceChunks(id, chunks);
                item = this.downloads.get(id)!;
            }

            for (const chunk of chunks) {
                state.chunks.set(chunk.id, {
                    id: chunk.id, index: chunk.index, start: chunk.startByte, end: chunk.endByte,
                    downloaded: chunk.downloadedBytes, persisted: chunk.downloadedBytes, lastPersistAt: Date.now(),
                });
            }
            state.item = item;
            await this.preparePartFile(state, item.downloadedSize === 0);

            const jobs = [...state.chunks.values()].map(async (chunk) => {
                try {
                    await this.downloadChunk(state, chunk);
                } catch (error) {
                    if (!state.controller.signal.aborted) state.controller.abort(error);
                    throw error;
                }
            });
            const results = await Promise.allSettled(jobs);
            const failure = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
            if (failure) throw failure.reason;
            await this.flushAll(state);

            if (state.controller.signal.aborted) throw state.controller.signal.reason || new Error("Download cancelled");
            await this.finish(state);
        } catch (error) {
            await this.flushAll(state).catch(() => undefined);
            const latest = this.downloads.get(id);
            const intentionallyStopped = state.reason !== null || latest?.status === "FLOATING" || latest?.status === "PAUSED";
            if (!intentionallyStopped && latest) {
                this.downloads.markError(id, errorMessage(error));
                this.hub.publish("download-state", {id, status: "ERROR", error: errorMessage(error)});
                this.hub.publish("stats-changed", {});
            }
        } finally {
            this.active.delete(id);
            state.resolveSettled();
        }
    }

    abort(id: string, reason: ActiveDownload["reason"]): boolean {
        const state = this.active.get(id);
        if (!state) return false;
        state.reason = reason;
        state.controller.abort(new Error(reason || "cancelled"));
        return true;
    }

    async abortAndWait(id: string, reason: ActiveDownload["reason"]): Promise<boolean> {
        const state = this.active.get(id);
        if (!state) return false;
        state.reason = reason;
        state.controller.abort(new Error(reason || "cancelled"));
        await state.settled;
        return true;
    }

    async shutdown(): Promise<void> {
        const ids = [...this.active.keys()];
        await Promise.all(ids.map((id) => this.abortAndWait(id, "shutdown")));
    }

    private createChunks(item: DownloadRecord): ChunkRecord[] {
        const count = item.supportsRange && item.totalSize !== null && item.totalSize > 0 ? item.chunkCount : 1;
        if (item.totalSize === null) {
            return [{
                id: createId(), downloadId: item.id, index: 0, startByte: 0, endByte: null,
                downloadedBytes: 0, status: "PENDING",
            }];
        }
        if (item.totalSize === 0) {
            return [{
                id: createId(), downloadId: item.id, index: 0, startByte: 0, endByte: -1,
                downloadedBytes: 0, status: "PENDING",
            }];
        }
        const chunkSize = Math.ceil(item.totalSize / count);
        const chunks: ChunkRecord[] = [];
        for (let index = 0; index < count; index += 1) {
            const start = index * chunkSize;
            if (start >= item.totalSize) break;
            chunks.push({
                id: createId(), downloadId: item.id, index, startByte: start,
                endByte: index === count - 1 ? item.totalSize - 1 : Math.min(item.totalSize - 1, start + chunkSize - 1),
                downloadedBytes: 0, status: "PENDING",
            });
        }
        return chunks;
    }

    private async probe(url: string, signal: AbortSignal): Promise<ProbeResult> {
        let totalSize: number | null = null;
        try {
            const head = await fetch(url, {
                method: "HEAD", redirect: "follow",
                signal: AbortSignal.any([signal, AbortSignal.timeout(this.settings.get().connectionTimeoutMs)]),
                headers: {"User-Agent": this.settings.get().userAgent, "Accept-Encoding": "identity"},
            });
            if (head.ok) {
                const length = Number(head.headers.get("content-length"));
                if (Number.isSafeInteger(length) && length >= 0) totalSize = length;
            }
        } catch (error) {
            if (signal.aborted) throw error;
        }

        try {
            const range = await fetch(url, {
                method: "GET", redirect: "follow",
                signal: AbortSignal.any([signal, AbortSignal.timeout(this.settings.get().connectionTimeoutMs)]),
                headers: {
                    Range: "bytes=0-0",
                    "User-Agent": this.settings.get().userAgent,
                    "Accept-Encoding": "identity"
                },
            });
            const contentRange = range.headers.get("content-range");
            if (range.status === 206 && contentRange) {
                const match = contentRange.match(/\/([0-9]+)$/);
                if (match) totalSize = Number(match[1]);
                await range.body?.cancel();
                return {totalSize, supportsRange: true};
            }
            if (range.ok && totalSize === null) {
                const length = Number(range.headers.get("content-length"));
                if (Number.isSafeInteger(length) && length >= 0) totalSize = length;
            }
            await range.body?.cancel();
        } catch (error) {
            if (signal.aborted) throw error;
        }
        return {totalSize, supportsRange: false};
    }

    private async preparePartFile(state: ActiveDownload, fresh: boolean): Promise<void> {
        let handle: FileHandle;
        try {
            handle = await fs.promises.open(state.tempPath, fresh ? "w+" : "r+");
        } catch (error: any) {
            if (!fresh && error?.code === "ENOENT") {
                this.downloads.resetProgress(state.item.id);
                for (const chunk of state.chunks.values()) {
                    chunk.downloaded = 0;
                    chunk.persisted = 0;
                }
                handle = await fs.promises.open(state.tempPath, "w+");
            } else {
                throw error;
            }
        }
        if (state.item.totalSize !== null) await handle.truncate(state.item.totalSize);
        else if (fresh) await handle.truncate(0);
        await handle.close();
    }

    private async downloadChunk(state: ActiveDownload, chunk: MemoryChunk): Promise<void> {
        const expected = chunk.end === null ? null : chunk.end - chunk.start + 1;
        if (expected !== null && chunk.downloaded >= expected) {
            this.downloads.persistChunkProgress(state.item.id, chunk.id, chunk.downloaded, "DONE");
            return;
        }

        const requestStart = chunk.start + chunk.downloaded;
        const headers: Record<string, string> = {
            "User-Agent": this.settings.get().userAgent,
            "Accept-Encoding": "identity",
        };
        if (state.item.supportsRange) {
            headers.Range = `bytes=${requestStart}-${chunk.end ?? ""}`;
        }
        const response = await fetch(state.item.url, {
            method: "GET", redirect: "follow", headers, signal: state.controller.signal,
        });
        if (!response.ok) throw new Error(`Remote server returned HTTP ${response.status}`);
        if (state.item.supportsRange && response.status !== 206) {
            throw new Error("Remote server stopped honoring byte-range requests");
        }
        if (state.item.supportsRange) {
            const contentRange = response.headers.get("content-range");
            const match = contentRange?.match(/^bytes\s+(\d+)-(\d+)\/(\d+|\*)$/i);
            if (!match || Number(match[1]) !== requestStart) {
                throw new Error("Remote server returned an invalid byte range");
            }
        }
        if (!response.body) throw new Error("Remote response has no body");

        if (state.item.totalSize === null && !state.item.supportsRange) {
            const length = Number(response.headers.get("content-length"));
            if (Number.isSafeInteger(length) && length >= 0) {
                state.item.totalSize = length;
                this.downloads.updateTotalSize(state.item.id, length);
            }
        }

        const handle = await fs.promises.open(state.tempPath, "r+");
        const reader = response.body.getReader();
        let position = chunk.start + chunk.downloaded;
        try {
            while (true) {
                const {done, value} = await this.readWithStallTimeout(reader, state.controller.signal);
                if (done) break;
                if (state.controller.signal.aborted) throw state.controller.signal.reason;
                let bytes = Buffer.from(value.buffer, value.byteOffset, value.byteLength);
                if (expected !== null) {
                    const remaining = expected - chunk.downloaded;
                    if (remaining <= 0) break;
                    if (bytes.length > remaining) bytes = bytes.subarray(0, remaining);
                }
                await handle.write(bytes, 0, bytes.length, position);
                position += bytes.length;
                chunk.downloaded += bytes.length;
                await this.maybePersist(state, chunk);
                this.emitProgress(state, chunk);
            }
        } finally {
            reader.releaseLock();
            await handle.close();
        }

        if (expected !== null && chunk.downloaded !== expected) {
            throw new Error(`Chunk ${chunk.index + 1} ended early`);
        }
        this.downloads.persistChunkProgress(state.item.id, chunk.id, chunk.downloaded, "DONE");
        chunk.persisted = chunk.downloaded;
        this.emitProgress(state, chunk, true);
    }

    private async readWithStallTimeout(
        reader: ReadableStreamDefaultReader<Uint8Array>,
        signal: AbortSignal,
    ): Promise<ReadableStreamReadResult<Uint8Array>> {
        let timer: NodeJS.Timeout | null = null;
        let rejectAbort: ((reason?: unknown) => void) | null = null;
        const onAbort = () => rejectAbort?.(signal.reason);
        try {
            return await Promise.race([
                reader.read(),
                new Promise<never>((_resolve, reject) => {
                    rejectAbort = reject;
                    timer = setTimeout(() => reject(new Error(`Download stream stalled for ${Math.round(this.settings.get().stallTimeoutMs / 1000)} seconds`)), this.settings.get().stallTimeoutMs);
                    timer.unref();
                    signal.addEventListener("abort", onAbort, {once: true});
                }),
            ]);
        } finally {
            if (timer) clearTimeout(timer);
            signal.removeEventListener("abort", onAbort);
        }
    }

    private async maybePersist(state: ActiveDownload, chunk: MemoryChunk): Promise<void> {
        const stamp = Date.now();
        if (chunk.downloaded - chunk.persisted >= this.settings.get().progressPersistBytes || stamp - chunk.lastPersistAt >= this.settings.get().progressPersistIntervalMs) {
            this.downloads.persistChunkProgress(state.item.id, chunk.id, chunk.downloaded, "ACTIVE");
            chunk.persisted = chunk.downloaded;
            chunk.lastPersistAt = stamp;
        }
    }

    private async flushAll(state: ActiveDownload): Promise<void> {
        for (const chunk of state.chunks.values()) {
            if (chunk.downloaded !== chunk.persisted) {
                this.downloads.persistChunkProgress(state.item.id, chunk.id, chunk.downloaded, "ACTIVE");
                chunk.persisted = chunk.downloaded;
            }
        }
    }

    private emitProgress(state: ActiveDownload, chunk: MemoryChunk, force = false): void {
        const stamp = Date.now();
        if (!force && stamp - state.lastEventAt < 120) return;
        const total = [...state.chunks.values()].reduce((sum, value) => sum + value.downloaded, 0);
        const speedElapsed = (stamp - state.lastSpeedAt) / 1000;
        if (speedElapsed >= 0.4) {
            state.speed = Math.max(0, (total - state.lastSpeedBytes) / speedElapsed);
            state.lastSpeedBytes = total;
            state.lastSpeedAt = stamp;
        }
        state.lastEventAt = stamp;
        const payload: ProgressPayload = {
            downloadId: state.item.id,
            chunkId: chunk.id,
            downloadedBytes: total,
            chunkDownloadedBytes: chunk.downloaded,
            totalSize: state.item.totalSize,
            speed: state.speed,
        };
        this.hub.publish("download-progress", payload);
    }

    private async finish(state: ActiveDownload): Promise<void> {
        const downloaded = [...state.chunks.values()].reduce((sum, chunk) => sum + chunk.downloaded, 0);
        if (state.item.totalSize === null) this.downloads.updateTotalSize(state.item.id, downloaded);
        await fs.promises.rename(state.tempPath, state.finalPath);
        this.downloads.markComplete(state.item.id);
        this.hub.publish("download-state", {id: state.item.id, status: "COMPLETED"});
        this.hub.publish("stats-changed", {});
    }
}
