import fs from "node:fs";
import {type Request, Router} from "express";
import type {CreateDownloadsPayload, DownloadFilters} from "../../types/api";
import type {DownloadStatus} from "../../types/models";
import {DownloadRepository} from "../repositories/downloadRepository";
import {DownloadFactory} from "../services/downloadFactory";
import {QueueManager} from "../services/queueManager";
import {RealtimeHub} from "../services/realtimeHub";
import {SchedulerService} from "../services/schedulerService";
import {outputPaths} from "../utils/paths";
import {boundedInteger} from "../utils/validation";

const statuses = new Set([
    "ALL", "ACTIVE", "FINISHED", "QUEUED", "PARKED", "SCHEDULED", "DOWNLOADING",
    "FLOATING", "PAUSED", "COMPLETED", "ERROR",
]);

function header(req: Request, name: string): string | undefined {
    const value = req.headers[name.toLowerCase()];
    return Array.isArray(value) ? value[0] : value;
}

function payloadFromRequest(req: Request): CreateDownloadsPayload {
    if (typeof req.body !== "string") return (req.body || {}) as CreateDownloadsPayload;
    const chunkHeader = header(req, "x-fletch-chunks");
    return {
        text: req.body,
        queueId: header(req, "x-fletch-queue"),
        action: (header(req, "x-fletch-action") || "start") as any,
        directory: header(req, "x-fletch-directory"),
        chunkCount: chunkHeader === undefined ? undefined : boundedInteger(chunkHeader, 4, 1, 16),
    };
}

async function deleteFiles(item: any): Promise<void> {
    const paths = outputPaths(item);
    await Promise.all([
        fs.promises.unlink(paths.finalPath).catch(() => undefined),
        fs.promises.unlink(paths.tempPath).catch(() => undefined),
    ]);
}

export function createDownloadRoutes(deps: {
    downloads: DownloadRepository;
    factory: DownloadFactory;
    queueManager: QueueManager;
    scheduler: SchedulerService;
    hub: RealtimeHub;
}): Router {
    const {downloads, factory, queueManager, scheduler, hub} = deps;
    const router = Router();

    // The sole external add API. It accepts JSON, text/plain, and text/uri-list.
    router.post("/v3/downloads", async (req, res, next) => {
        try {
            const result = await factory.create(payloadFromRequest(req));
            for (const item of result.created) {
                if (item.status === "QUEUED") queueManager.enqueue(item.id);
                hub.publish("download-created", {id: item.id});
            }
            scheduler.refresh();
            res.status(result.errors.length ? 207 : 201).json({
                success: result.created.length > 0,
                created: result.created,
                errors: result.errors,
            });
        } catch (error) {
            next(error);
        }
    });

    router.get("/downloads", (req, res, next) => {
        try {
            const requestedStatus = String(req.query.status || "ALL").toUpperCase();
            const filters: DownloadFilters = {
                page: boundedInteger(req.query.page, 1, 1, 1_000_000),
                pageSize: boundedInteger(req.query.pageSize, 30, 10, 100),
                search: String(req.query.search || ""),
                status: statuses.has(requestedStatus) ? requestedStatus as DownloadStatus | "ACTIVE" | "FINISHED" | "ALL" : "ALL",
                queueId: req.query.queueId ? String(req.query.queueId) : undefined,
            };
            res.json(downloads.list(filters));
        } catch (error) {
            next(error);
        }
    });

    router.get("/downloads/:id", (req, res) => {
        const item = downloads.get(req.params.id, true);
        if (!item) return res.status(404).json({error: "Download not found"});
        res.json(item);
    });

    router.post("/downloads/:id/start", (req, res) => {
        if (!queueManager.start(req.params.id)) return res.status(409).json({error: "Download cannot be started"});
        scheduler.refresh();
        res.json({success: true});
    });

    router.post("/downloads/:id/pause", (req, res) => {
        const status = queueManager.pause(req.params.id, req.query.release === "true");
        if (!status) return res.status(409).json({error: "Download cannot be paused"});
        res.json({success: true, status});
    });

    router.post("/downloads/:id/release", (req, res) => {
        if (!queueManager.release(req.params.id)) return res.status(409).json({error: "Float slot cannot be released"});
        res.json({success: true});
    });

    router.post("/downloads/:id/stop", async (req, res, next) => {
        try {
            if (!await queueManager.stopItem(req.params.id)) return res.status(409).json({error: "Download cannot be stopped"});
            res.json({success: true, status: "PARKED"});
        } catch (error) {
            next(error);
        }
    });


    router.delete("/downloads/:id", async (req, res, next) => {
        try {
            const item = downloads.get(req.params.id);
            if (!item) return res.status(404).json({error: "Download not found"});
            await queueManager.remove(item.id);
            downloads.delete(item.id);
            queueManager.checkQueueDrained(item.queueId);
            if (req.query.deleteFile === "true") await deleteFiles(item);
            scheduler.refresh();
            hub.publish("download-deleted", {id: item.id});
            hub.publish("stats-changed", {});
            res.json({success: true, fileDeleted: req.query.deleteFile === "true"});
        } catch (error) {
            next(error);
        }
    });

    router.post("/downloads/clear/list", async (req, res, next) => {
        try {
            const scope = ["completed", "terminal", "all"].includes(req.body?.scope) ? req.body.scope : "completed";
            const records = downloads.recordsForClear(scope);
            await Promise.all(records.map((item) => queueManager.remove(item.id)));
            const removed = downloads.deleteMany(records.map((item) => item.id));
            for (const queueId of new Set(records.map((item) => item.queueId))) queueManager.checkQueueDrained(queueId);
            if (req.body?.deleteFiles === true) await Promise.all(records.map(deleteFiles));
            scheduler.refresh();
            hub.publish("list-cleared", {removed});
            hub.publish("stats-changed", {});
            res.json({success: true, removed, filesPreserved: req.body?.deleteFiles !== true});
        } catch (error) {
            next(error);
        }
    });

    return router;
}
