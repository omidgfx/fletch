import {Router} from "express";
import type {PauseBehavior, QueueKind} from "../../types/models";
import {QueueRepository} from "../repositories/queueRepository";
import {QueueManager} from "../services/queueManager";
import {SchedulerService} from "../services/schedulerService";
import {normalizeDirectory} from "../utils/paths";
import {boundedInteger, nonEmptyString} from "../utils/validation";

function validTime(value: unknown, fallback: string): string {
    const text = String(value ?? fallback);
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(text) ? text : fallback;
}

function parseDays(value: unknown, fallback: number[]): number[] {
    if (!Array.isArray(value)) return fallback;
    return [...new Set(value.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))];
}

function timestamp(value: unknown, fallback: number | null): number | null {
    if (value === null || value === "") return null;
    if (value === undefined) return fallback;
    const parsed = typeof value === "number" ? value : new Date(String(value)).getTime();
    if (!Number.isFinite(parsed)) throw new Error("Invalid session queue date/time");
    return parsed;
}

function parseInput(body: any, current?: any) {
    const pauseBehavior = String(body.pauseBehavior ?? current?.pauseBehavior ?? "HOLD").toUpperCase() as PauseBehavior;
    if (!(["HOLD", "RELEASE"] as string[]).includes(pauseBehavior)) throw new Error("Invalid pause behavior");
    const kind = String(body.kind ?? current?.kind ?? "ROUTINE").toUpperCase() as QueueKind;
    if (!(["SESSION", "ROUTINE"] as string[]).includes(kind)) throw new Error("Invalid queue kind");
    const sessionStartAt = timestamp(body.sessionStartAt, current?.sessionStartAt ?? null);
    const sessionEndAt = timestamp(body.sessionEndAt, current?.sessionEndAt ?? null);
    const scheduleEnabled = body.scheduleEnabled === undefined ? current?.scheduleEnabled ?? false : Boolean(body.scheduleEnabled);
    if (kind === "SESSION" && scheduleEnabled && (sessionStartAt === null || sessionEndAt === null || sessionEndAt <= sessionStartAt)) {
        throw new Error("Session Queues require an end time after their start time");
    }
    return {
        name: nonEmptyString(body.name ?? current?.name, "Queue name", 60),
        maxConcurrent: boundedInteger(body.maxConcurrent, current?.maxConcurrent ?? 1, 1, 32),
        defaultChunkCount: boundedInteger(body.defaultChunkCount, current?.defaultChunkCount ?? 4, 1, 16),
        defaultDirectory: normalizeDirectory(body.defaultDirectory ?? current?.defaultDirectory ?? ""),
        pauseBehavior,
        enabled: body.enabled === undefined ? current?.enabled ?? true : Boolean(body.enabled),
        scheduleEnabled,
        scheduleStart: validTime(body.scheduleStart, current?.scheduleStart ?? "00:00"),
        scheduleEnd: validTime(body.scheduleEnd, current?.scheduleEnd ?? "23:59"),
        scheduleDays: parseDays(body.scheduleDays, current?.scheduleDays ?? [0, 1, 2, 3, 4, 5, 6]),
        kind,
        sessionStartAt,
        sessionEndAt,
    };
}

export function createQueueRoutes(repository: QueueRepository, manager: QueueManager, scheduler: SchedulerService): Router {
    const router = Router();
    const sendQueues = (_req: any, res: any) => res.json(manager.listQueuesWithCounts());
    router.get("/queues", sendQueues);

    router.post("/queues", (req, res, next) => {
        try {
            const queue = repository.create(parseInput(req.body));
            scheduler.refresh();
            res.status(201).json({...queue, ...manager.listQueuesWithCounts().find((item) => item.id === queue.id)});
        } catch (error) {
            next(error);
        }
    });
    router.put("/queues/:id", (req, res, next) => {
        try {
            const current = repository.get(req.params.id);
            if (!current) return res.status(404).json({error: "Queue not found"});
            if (current.builtIn) return res.status(409).json({error: "Float Queue is configured from Application Settings"});
            const parsed = parseInput(req.body, current);
            let queue = repository.update(req.params.id, parsed);
            if (queue && queue.runtimeState === "STALE") {
                queue = repository.updateRuntime(queue.id, {
                    runtimeState: "READY",
                    runMode: null,
                    handledWindowKey: null,
                    activeWindowKey: null
                });
            }
            scheduler.refresh();
            res.json(queue);
        } catch (error) {
            next(error);
        }
    });

    router.post("/queues/:id/run", async (req, res, next) => {
        try {
            const respectsWindow = req.body?.mode === "window";
            const started = respectsWindow ? await manager.runCurrentWindow(req.params.id) : await manager.runQueueNow(req.params.id);
            if (!started) return res.status(409).json({error: respectsWindow ? "This Session Queue is not inside a usable window or has no pending files" : "Queue has no pending files or cannot be started"});
            res.json(manager.listQueuesWithCounts().find((queue) => queue.id === req.params.id));
        } catch (error) {
            next(error);
        }
    });
    router.post("/queues/:id/pause", async (req, res, next) => {
        try {
            if (!await manager.pauseQueue(req.params.id)) return res.status(409).json({error: "Queue has no pending files or cannot be paused"});
            res.json(manager.listQueuesWithCounts().find((queue) => queue.id === req.params.id));
        } catch (error) {
            next(error);
        }
    });
    router.post("/queues/:id/stop", async (req, res, next) => {
        try {
            if (!await manager.stopQueue(req.params.id)) return res.status(409).json({error: "Queue has no pending files or cannot be stopped"});
            res.json(manager.listQueuesWithCounts().find((queue) => queue.id === req.params.id));
        } catch (error) {
            next(error);
        }
    });
    router.post("/queues/:id/revive", (req, res) => {
        if (!manager.reviveQueue(req.params.id)) return res.status(409).json({error: "Only archived Session Queues can be revived"});
        res.json(manager.listQueuesWithCounts().find((queue) => queue.id === req.params.id));
    });

    router.delete("/queues/:id", (req, res, next) => {
        try {
            const current = repository.get(req.params.id);
            if (!current) return res.status(404).json({error: "Queue not found"});
            if (current.builtIn) return res.status(409).json({error: "The built-in Float Queue cannot be deleted"});
            if (!repository.delete(req.params.id)) return res.status(404).json({error: "Queue not found"});
            scheduler.refresh();
            res.json({success: true});
        } catch (error: any) {
            if (String(error?.message).includes("FOREIGN KEY")) return res.status(409).json({error: "Archive this queue instead; download history still references it"});
            next(error);
        }
    });
    return router;
}
