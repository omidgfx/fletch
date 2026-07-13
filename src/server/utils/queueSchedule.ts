import type {DownloadQueue} from "../../types/models";

export interface QueueWindow {
    key: string;
    start: number;
    end: number;
    open: boolean;
}

function minutes(value: string): number {
    const match = /^(\d{2}):(\d{2})$/.exec(value);
    if (!match) return 0;
    return Math.max(0, Math.min(1439, Number(match[1]) * 60 + Number(match[2])));
}

function routineWindowFromStart(queue: DownloadQueue, startDay: Date, at: Date): QueueWindow {
    const start = new Date(startDay);
    start.setHours(0, minutes(queue.scheduleStart), 0, 0);
    const end = new Date(startDay);
    end.setHours(0, minutes(queue.scheduleEnd), 0, 0);
    if (minutes(queue.scheduleEnd) <= minutes(queue.scheduleStart)) end.setDate(end.getDate() + 1);
    return {
        key: String(start.getTime()),
        start: start.getTime(),
        end: end.getTime(),
        open: at.getTime() >= start.getTime() && at.getTime() < end.getTime()
    };
}

export function currentQueueWindow(queue: DownloadQueue, at = new Date()): QueueWindow | null {
    if (!queue.scheduleEnabled) return null;
    if (queue.kind === "SESSION") {
        if (queue.sessionStartAt === null || queue.sessionEndAt === null) return null;
        return {
            key: String(queue.sessionStartAt), start: queue.sessionStartAt, end: queue.sessionEndAt,
            open: at.getTime() >= queue.sessionStartAt && at.getTime() < queue.sessionEndAt,
        };
    }
    for (const offset of [-1, 0]) {
        const day = new Date(at);
        day.setHours(0, 0, 0, 0);
        day.setDate(day.getDate() + offset);
        if (!queue.scheduleDays.includes(day.getDay())) continue;
        const window = routineWindowFromStart(queue, day, at);
        if (window.open) return window;
    }
    return null;
}

export function isQueueScheduleOpen(queue: DownloadQueue, at = new Date()): boolean {
    return !queue.scheduleEnabled || Boolean(currentQueueWindow(queue, at)?.open);
}

export function nextQueueScheduleBoundary(queues: DownloadQueue[], now = new Date()): number | null {
    const candidates: number[] = [];
    for (const queue of queues) {
        if (!queue.enabled || !queue.scheduleEnabled || queue.runtimeState === "ARCHIVED") continue;
        if (queue.kind === "SESSION") {
            if (queue.sessionStartAt !== null && queue.sessionStartAt > now.getTime()) candidates.push(queue.sessionStartAt);
            if (queue.sessionEndAt !== null && queue.sessionEndAt > now.getTime()) candidates.push(queue.sessionEndAt);
            continue;
        }
        for (let offset = -1; offset <= 8; offset += 1) {
            const day = new Date(now);
            day.setHours(0, 0, 0, 0);
            day.setDate(day.getDate() + offset);
            if (!queue.scheduleDays.includes(day.getDay())) continue;
            const window = routineWindowFromStart(queue, day, now);
            if (window.start > now.getTime()) candidates.push(window.start);
            if (window.end > now.getTime()) candidates.push(window.end);
        }
    }
    return candidates.length ? Math.min(...candidates) : null;
}
