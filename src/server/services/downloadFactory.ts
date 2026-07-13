import path from "node:path";
import type {AddAction, CreateDownloadsPayload} from "../../types/api";
import type {DownloadRecord, DownloadStatus} from "../../types/models";
import {DownloadRepository, type NewDownload} from "../repositories/downloadRepository";
import {QueueRepository} from "../repositories/queueRepository";
import {createId} from "../utils/ids";
import {
    candidateFilename,
    filenameFromUrl,
    normalizeDirectory,
    pathExists,
    sanitizeFilename,
    validateDownloadUrl,
} from "../utils/paths";
import {boundedInteger} from "../utils/validation";
import {SettingsService} from "./settingsService";

interface RawItem {
    url: string;
    filename?: string;
    directory?: string
}

export interface CreateResult {
    created: DownloadRecord[];
    errors: Array<{ input: string; error: string }>;
}

export class DownloadFactory {
    constructor(
        private readonly downloads: DownloadRepository,
        private readonly queues: QueueRepository,
        private readonly settings: SettingsService,
    ) {
    }

    async create(payload: CreateDownloadsPayload): Promise<CreateResult> {
        const queueId = payload.queueId || "float";
        const queue = this.queues.get(queueId);
        if (!queue) throw new Error("Selected queue does not exist");
        if (queue.runtimeState === "ARCHIVED") throw new Error("This Session Queue is archived. Revive it before adding new files.");
        const action = (payload.action || "start") as AddAction;
        if (!["start", "queue"].includes(action)) {
            throw new Error("Invalid add action. Scheduling is configured on the queue in Fletch v3.");
        }

        const rawItems = this.collectItems(payload);
        if (!rawItems.length) throw new Error("No download links were supplied");
        const maxBatchSize = this.settings.get().maxBatchSize;
        if (rawItems.length > maxBatchSize) throw new Error(`A batch is limited to ${maxBatchSize} links`);

        const storageRoot = path.resolve(this.settings.get().downloadDirectory);
        const records: NewDownload[] = [];
        const errors: CreateResult["errors"] = [];
        const reserved = new Set<string>();

        for (const raw of rawItems) {
            try {
                const url = validateDownloadUrl(raw.url);
                const directory = normalizeDirectory(raw.directory ?? payload.directory ?? queue.defaultDirectory);
                const requestedName = sanitizeFilename(raw.filename || (rawItems.length === 1 ? payload.filename || "" : "") || filenameFromUrl(url));
                const filename = await this.uniqueFilename(storageRoot, directory, requestedName, reserved);
                const stamp = Date.now();
                const status: DownloadStatus = action === "queue" ? "PARKED" : "QUEUED";
                records.push({
                    id: createId(), url, filename, directory, storageRoot,
                    chunkCount: boundedInteger(payload.chunkCount, queue.defaultChunkCount, 1, 16),
                    status, queueId, priority: boundedInteger(payload.priority, 0, -100, 100),
                    scheduledAt: null,
                    createdAt: stamp,
                });
            } catch (error) {
                errors.push({input: raw.url, error: error instanceof Error ? error.message : String(error)});
            }
        }

        let created: DownloadRecord[] = [];
        if (records.length) created = this.downloads.createMany(records);
        return {created, errors};
    }

    private collectItems(payload: CreateDownloadsPayload): RawItem[] {
        if (Array.isArray(payload.items)) return payload.items;
        const lines: string[] = [];
        if (payload.url) lines.push(payload.url);
        if (Array.isArray(payload.urls)) lines.push(...payload.urls);
        if (payload.text) lines.push(...payload.text.split(/\r?\n/));
        return lines
            .map((url) => String(url).trim())
            .filter((url) => Boolean(url) && !url.startsWith("#"))
            .map((url) => ({url}));
    }

    private async uniqueFilename(root: string, directory: string, base: string, reserved: Set<string>): Promise<string> {
        for (let index = 0; index < 100_000; index += 1) {
            const filename = candidateFilename(base, index);
            const key = `${root}\0${directory}\0${filename}`;
            const fullPath = path.resolve(root, directory, filename);
            if (!reserved.has(key) && !this.downloads.filenameExists(root, directory, filename) && !(await pathExists(fullPath))) {
                reserved.add(key);
                return filename;
            }
        }
        throw new Error("Could not allocate a unique filename");
    }
}
