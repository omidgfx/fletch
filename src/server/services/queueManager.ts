import type {DownloadQueue} from "../../types/models";
import {DownloadRepository} from "../repositories/downloadRepository";
import {QueueRepository} from "../repositories/queueRepository";
import {currentQueueWindow, isQueueScheduleOpen} from "../utils/queueSchedule";
import {DownloadService} from "./downloadService";
import {RealtimeHub} from "./realtimeHub";
import {SettingsService} from "./settingsService";

export class QueueManager {
    private readonly waiting = new Map<string, string[]>();
    private readonly running = new Map<string, string>();
    private readonly held = new Map<string, string>();
    private processing = false;
    private cursor = 0;

    constructor(
        private readonly downloads: DownloadRepository,
        private readonly queues: QueueRepository,
        private readonly settings: SettingsService,
        private readonly service: DownloadService,
        private readonly hub: RealtimeHub,
    ) {
    }

    initialize(): void {
        for (const queue of this.queues.list()) {
            this.waiting.set(queue.id, []);
            // Scheduled work that was running when the process stopped must never
            // silently resume after its start boundary was missed.
            if (queue.scheduleEnabled && queue.runtimeState === "RUNNING" && queue.runMode !== "OVERRIDE") {
                this.queues.updateRuntime(queue.id, {runtimeState: "STALE", runMode: null, activeWindowKey: null});
            }
        }
        for (const item of this.downloads.listByStatus("FLOATING")) this.held.set(item.id, item.queueId);
        for (const item of this.downloads.recoverInterrupted()) this.enqueue(item.id);
        this.requestProcess();
    }

    listQueuesWithCounts(): DownloadQueue[] {
        return this.queues.list().map((queue) => ({...queue, ...this.downloads.queueCounts(queue.id)}));
    }

    enqueue(id: string, front = false): void {
        const item = this.downloads.get(id);
        if (!item || item.status !== "QUEUED") return;
        this.removeFromWaiting(id);
        const list = this.waiting.get(item.queueId) || [];
        if (front) list.unshift(id); else list.push(id);
        this.waiting.set(item.queueId, list);
        this.requestProcess();
        this.publishQueueChange();
    }

    start(id: string): boolean {
        const item = this.downloads.get(id);
        if (!item || item.status === "COMPLETED" || item.status === "DOWNLOADING") return false;
        const queue = this.queues.get(item.queueId);
        if (!queue || queue.runtimeState === "ARCHIVED") return false;
        if (item.status === "FLOATING") this.held.delete(id);
        if (!this.downloads.markQueued(id)) return false;
        this.enqueue(id, true);
        this.hub.publish("download-state", {id, status: "QUEUED"});
        return true;
    }

    pause(id: string, forceRelease = false): "FLOATING" | "PAUSED" | "PARKED" | null {
        const item = this.downloads.get(id);
        if (!item) return null;
        if (item.status === "QUEUED" || item.status === "SCHEDULED" || item.status === "PARKED") {
            this.removeFromWaiting(id);
            this.downloads.setStatus(id, "PARKED");
            this.hub.publish("download-state", {id, status: "PARKED"});
            return "PARKED";
        }
        if (item.status !== "DOWNLOADING") return null;
        const queue = this.queues.get(item.queueId);
        const hold = !forceRelease && queue?.pauseBehavior !== "RELEASE";
        const status = hold ? "FLOATING" : "PAUSED";
        this.downloads.setStatus(id, status);
        if (hold) this.held.set(id, item.queueId);
        this.service.abort(id, "pause");
        this.hub.publish("download-state", {id, status});
        this.publishQueueChange();
        this.requestProcess();
        return status;
    }

    release(id: string): boolean {
        const item = this.downloads.get(id);
        if (!item || item.status !== "FLOATING") return false;
        this.held.delete(id);
        this.downloads.setStatus(id, "PAUSED");
        this.hub.publish("download-state", {id, status: "PAUSED"});
        this.publishQueueChange();
        this.requestProcess();
        return true;
    }

    async stopItem(id: string): Promise<boolean> {
        const item = this.downloads.get(id);
        if (!item || item.status === "COMPLETED") return false;
        this.removeFromWaiting(id);
        this.held.delete(id);
        this.downloads.setStatus(id, "PARKED");
        await this.service.abortAndWait(id, "pause");
        this.hub.publish("download-state", {id, status: "PARKED"});
        this.publishQueueChange();
        this.requestProcess();
        return true;
    }

    async remove(id: string): Promise<void> {
        this.removeFromWaiting(id);
        this.held.delete(id);
        await this.service.abortAndWait(id, "delete");
        this.requestProcess();
    }

    async runQueueNow(queueId: string): Promise<boolean> {
        const queue = this.queues.get(queueId);
        if (!queue || queue.runtimeState === "ARCHIVED" || this.downloads.queueCounts(queueId).pendingCount === 0) return false;
        const currentWindow = currentQueueWindow(queue);
        const runtime = queue.kind === "SESSION"
            ? {
                runtimeState: "RUNNING" as const,
                runMode: "OVERRIDE" as const,
                scheduleEnabled: false,
                sessionStartAt: null,
                sessionEndAt: null,
                activeWindowKey: null
            }
            : {
                runtimeState: "RUNNING" as const,
                runMode: "OVERRIDE" as const,
                activeWindowKey: currentWindow?.key || null,
                handledWindowKey: currentWindow?.key || queue.handledWindowKey
            };
        this.queues.updateRuntime(queueId, runtime);
        this.activateQueue(queueId, true);
        this.publishQueueState(queueId);
        return true;
    }

    async runCurrentWindow(queueId: string): Promise<boolean> {
        const queue = this.queues.get(queueId);
        const window = queue ? currentQueueWindow(queue) : null;
        if (!queue || queue.kind !== "SESSION" || !window?.open || queue.runtimeState === "ARCHIVED" || this.downloads.queueCounts(queueId).pendingCount === 0) return false;
        this.queues.updateRuntime(queueId, {
            runtimeState: "RUNNING", runMode: "WINDOW", handledWindowKey: window.key, activeWindowKey: window.key,
        });
        this.activateQueue(queueId, true);
        this.publishQueueState(queueId);
        return true;
    }

    async pauseQueue(queueId: string): Promise<boolean> {
        const queue = this.queues.get(queueId);
        if (!queue || queue.runtimeState === "ARCHIVED" || this.downloads.queueCounts(queueId).pendingCount === 0) return false;
        this.queues.updateRuntime(queueId, {runtimeState: "PAUSED"});
        await this.suspendQueue(queueId);
        this.publishQueueState(queueId);
        return true;
    }

    async stopQueue(queueId: string): Promise<boolean> {
        const queue = this.queues.get(queueId);
        if (!queue || queue.runtimeState === "ARCHIVED" || this.downloads.queueCounts(queueId).pendingCount === 0) return false;
        this.queues.updateRuntime(queueId, queue.kind === "SESSION"
            ? {
                runtimeState: "STOPPED",
                runMode: null,
                scheduleEnabled: false,
                sessionStartAt: null,
                sessionEndAt: null,
                activeWindowKey: null
            }
            : {runtimeState: "STOPPED", runMode: null, activeWindowKey: null});
        await this.suspendQueue(queueId);
        this.publishQueueState(queueId);
        return true;
    }

    reviveQueue(queueId: string): boolean {
        const queue = this.queues.get(queueId);
        if (!queue || queue.kind !== "SESSION" || queue.runtimeState !== "ARCHIVED") return false;
        this.queues.updateRuntime(queueId, {
            runtimeState: "STOPPED", runMode: null, scheduleEnabled: false,
            sessionStartAt: null, sessionEndAt: null, handledWindowKey: null,
            activeWindowKey: null, archivedAt: null,
        });
        this.publishQueueState(queueId);
        return true;
    }

    autoStartQueue(queueId: string, windowKey: string): void {
        const queue = this.queues.get(queueId);
        if (!queue || !queue.enabled || queue.runtimeState === "ARCHIVED" || queue.runMode === "OVERRIDE") return;
        this.queues.updateRuntime(queueId, {
            runtimeState: "RUNNING", runMode: "AUTO", handledWindowKey: windowKey, activeWindowKey: windowKey,
        });
        this.activateQueue(queueId, false);
        this.publishQueueState(queueId);
    }

    markQueueStale(queueId: string, windowKey: string): void {
        const queue = this.queues.get(queueId);
        if (!queue || queue.runtimeState === "ARCHIVED" || queue.runMode === "OVERRIDE") return;
        this.queues.updateRuntime(queueId, {
            runtimeState: "STALE", runMode: null, handledWindowKey: windowKey, activeWindowKey: windowKey,
        });
        this.publishQueueState(queueId);
    }

    async autoStopQueue(queueId: string, windowKey: string): Promise<void> {
        const queue = this.queues.get(queueId);
        if (!queue || queue.runMode === "OVERRIDE" || queue.activeWindowKey !== windowKey) return;
        const counts = this.downloads.queueCounts(queueId);
        const nextState = queue.kind === "SESSION"
            ? (counts.pendingCount === 0 ? "ARCHIVED" : "STALE")
            : "READY";
        this.queues.updateRuntime(queueId, {
            runtimeState: nextState, runMode: null, activeWindowKey: null,
            archivedAt: nextState === "ARCHIVED" ? Date.now() : null,
        });
        await this.suspendQueue(queueId);
        this.publishQueueState(queueId);
    }

    checkQueueDrained(queueId: string): void {
        const queue = this.queues.get(queueId);
        if (!queue || this.downloads.queueCounts(queueId).pendingCount !== 0) return;
        if (queue.kind === "SESSION" && queue.runtimeState !== "ARCHIVED") {
            this.queues.updateRuntime(queueId, {
                runtimeState: "ARCHIVED",
                runMode: null,
                activeWindowKey: null,
                archivedAt: Date.now()
            });
            this.publishQueueState(queueId);
        } else if (queue.kind === "ROUTINE" && queue.runMode === "OVERRIDE") {
            this.queues.updateRuntime(queueId, {runtimeState: "READY", runMode: null, activeWindowKey: null});
            this.publishQueueState(queueId);
        }
    }

    reconfigure(): void {
        for (const queue of this.queues.list()) if (!this.waiting.has(queue.id)) this.waiting.set(queue.id, []);
        this.requestProcess();
        this.publishQueueChange();
    }

    snapshot(): { activeThreads: number; queuedCount: number; floatingCount: number } {
        return {
            activeThreads: this.running.size,
            queuedCount: [...this.waiting.values()].reduce((sum, list) => sum + list.length, 0),
            floatingCount: this.held.size,
        };
    }

    async shutdown(): Promise<void> {
        for (const id of this.running.keys()) this.downloads.setStatus(id, "QUEUED");
        await this.service.shutdown();
    }

    private activateQueue(queueId: string, includeParked: boolean): void {
        for (const [id, heldQueue] of this.held) if (heldQueue === queueId) this.held.delete(id);
        for (const item of this.downloads.activateQueueDownloads(queueId, includeParked)) this.enqueue(item.id, true);
        this.requestProcess();
    }

    private async suspendQueue(queueId: string): Promise<void> {
        const activeIds = this.downloads.suspendActiveQueueDownloads(queueId);
        await Promise.all(activeIds.map(async (id) => {
            this.held.delete(id);
            await this.service.abortAndWait(id, "pause");
            this.enqueue(id, true);
        }));
        this.requestProcess();
    }

    private publishQueueState(queueId: string): void {
        this.hub.publish("queue-state", {queueId, queue: this.queues.get(queueId)});
        this.publishQueueChange();
    }

    private publishQueueChange(): void {
        this.hub.publish("queue-changed", this.snapshot());
    }

    private requestProcess(): void {
        if (this.processing) return;
        this.processing = true;
        queueMicrotask(() => {
            this.processing = false;
            this.process();
        });
    }

    private process(): void {
        const globalLimit = this.settings.get().globalMaxConcurrent;
        while (this.running.size + this.held.size < globalLimit) {
            const candidate = this.takeCandidate();
            if (!candidate) break;
            const {id, queueId} = candidate;
            this.running.set(id, queueId);
            this.publishQueueChange();
            this.service.start(id)
                .catch((error) => console.error(`Download ${id} failed:`, error))
                .finally(() => {
                    this.running.delete(id);
                    this.checkQueueDrained(queueId);
                    this.publishQueueChange();
                    this.requestProcess();
                });
        }
    }

    private takeCandidate(): { id: string; queueId: string } | null {
        const queues = this.queues.list();
        if (!queues.length) return null;
        for (let offset = 0; offset < queues.length; offset += 1) {
            const index = (this.cursor + offset) % queues.length;
            const queue = queues[index];
            if (!this.hasCapacity(queue)) continue;
            const list = this.waiting.get(queue.id) || [];
            while (list.length) {
                const id = list[0];
                if (this.running.has(id)) break;
                const item = this.downloads.get(id);
                if (!item || item.status !== "QUEUED" || item.queueId !== queue.id) {
                    list.shift();
                    continue;
                }
                list.shift();
                this.cursor = (index + 1) % queues.length;
                return {id, queueId: queue.id};
            }
        }
        return null;
    }

    private hasCapacity(queue: DownloadQueue): boolean {
        if (!queue.enabled || queue.runtimeState === "ARCHIVED" || queue.runtimeState === "PAUSED" || queue.runtimeState === "STOPPED" || queue.runtimeState === "STALE") return false;
        if (queue.scheduleEnabled) {
            if (queue.runtimeState !== "RUNNING") return false;
            if (queue.runMode !== "OVERRIDE" && !isQueueScheduleOpen(queue)) return false;
        }
        let occupied = 0;
        for (const queueId of this.running.values()) if (queueId === queue.id) occupied += 1;
        for (const queueId of this.held.values()) if (queueId === queue.id) occupied += 1;
        return occupied < queue.maxConcurrent;
    }

    private removeFromWaiting(id: string): void {
        for (const [queueId, list] of this.waiting) {
            const filtered = list.filter((value) => value !== id);
            if (filtered.length !== list.length) this.waiting.set(queueId, filtered);
        }
    }
}
