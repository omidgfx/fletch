import {DownloadRepository} from "../repositories/downloadRepository";
import {QueueRepository} from "../repositories/queueRepository";
import {currentQueueWindow, nextQueueScheduleBoundary} from "../utils/queueSchedule";
import {QueueManager} from "./queueManager";
import {RealtimeHub} from "./realtimeHub";

type WakeReason = "boot" | "configuration" | "timer";

export class SchedulerService {
    private timer: NodeJS.Timeout | null = null;
    private watchdog: NodeJS.Timeout | null = null;
    private waking = false;

    constructor(
        private readonly downloads: DownloadRepository,
        private readonly queues: QueueRepository,
        private readonly queueManager: QueueManager,
        private readonly hub: RealtimeHub,
        private readonly processStartedAt: number,
    ) {
    }

    initialize(): void {
        void this.wake("boot");
        this.watchdog = setInterval(() => void this.wake("timer"), 30_000);
        this.watchdog.unref();
    }

    refresh(): void {
        void this.wake("configuration");
    }

    stop(): void {
        if (this.timer) clearTimeout(this.timer);
        if (this.watchdog) clearInterval(this.watchdog);
        this.timer = null;
        this.watchdog = null;
    }

    private async wake(reason: WakeReason): Promise<void> {
        if (this.waking) return;
        this.waking = true;
        try {
            // Retain recovery for old v3 per-download schedules. New schedules live on queues.
            for (const item of this.downloads.listDueScheduled(Date.now())) {
                if (this.downloads.markQueued(item.id)) {
                    this.queueManager.enqueue(item.id);
                    this.hub.publish("download-state", {id: item.id, status: "QUEUED"});
                }
            }

            const now = new Date();
            for (const original of this.queues.list()) {
                if (!original.enabled || !original.scheduleEnabled || original.runtimeState === "ARCHIVED") continue;
                const window = currentQueueWindow(original, now);

                if (original.activeWindowKey && (!window || window.key !== original.activeWindowKey)) {
                    await this.queueManager.autoStopQueue(original.id, original.activeWindowKey);
                }

                const queue = this.queues.get(original.id)!;
                const current = currentQueueWindow(queue, now);
                if (current?.open && queue.handledWindowKey !== current.key) {
                    const reachedOnTime = now.getTime() - current.start <= 90_000;
                    const processWasAlreadyRunning = this.processStartedAt <= current.start;
                    if ((reason === "timer" && reachedOnTime) || (reason === "boot" && processWasAlreadyRunning)) {
                        this.queueManager.autoStartQueue(queue.id, current.key);
                    } else {
                        this.queueManager.markQueueStale(queue.id, current.key);
                    }
                } else if (queue.kind === "SESSION" && queue.sessionStartAt !== null && queue.sessionEndAt !== null
                    && now.getTime() >= queue.sessionEndAt && !queue.handledWindowKey) {
                    this.queueManager.markQueueStale(queue.id, String(queue.sessionStartAt));
                }
            }
            this.queueManager.reconfigure();
            this.hub.publish("queue-schedule-changed", {});
        } finally {
            this.waking = false;
            this.armNext();
        }
    }

    private armNext(): void {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        const candidates = [this.downloads.nextScheduledAt(), nextQueueScheduleBoundary(this.queues.list())]
            .filter((value): value is number => value !== null);
        if (!candidates.length) return;
        const next = Math.min(...candidates);
        const delay = Math.max(0, Math.min(2_147_000_000, next - Date.now() + 50));
        this.timer = setTimeout(() => void this.wake("timer"), delay);
        this.timer.unref();
    }
}
