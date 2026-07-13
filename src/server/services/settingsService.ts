import fs from "node:fs";
import path from "node:path";
import type {AppSettings, PauseBehavior} from "../../types/models";
import {QueueRepository} from "../repositories/queueRepository";
import {SettingsRepository} from "../repositories/settingsRepository";
import {normalizeDirectory} from "../utils/paths";
import {boundedInteger} from "../utils/validation";

export class SettingsService {
    private value!: AppSettings;

    constructor(
        private readonly repository: SettingsRepository,
        private readonly queues: QueueRepository,
    ) {
    }

    initialize(): AppSettings {
        const defaultRoot = path.resolve(process.env.DOWNLOAD_DIR || "./downloads");
        const float = this.queues.get("float");
        const current: AppSettings = {
            downloadDirectory: path.resolve(this.repository.get<string>("downloadDirectory") || defaultRoot),
            globalMaxConcurrent: this.repository.get<number>("globalMaxConcurrent") || 3,
            defaultQueueId: "float",
            pageSize: this.repository.get<number>("pageSize") || 30,
            floatMaxConcurrent: this.repository.get<number>("floatMaxConcurrent") || float?.maxConcurrent || 2,
            floatDefaultChunkCount: this.repository.get<number>("floatDefaultChunkCount") || float?.defaultChunkCount || 4,
            floatDefaultDirectory: this.repository.get<string>("floatDefaultDirectory") ?? float?.defaultDirectory ?? "",
            floatPauseBehavior: this.repository.get<PauseBehavior>("floatPauseBehavior") || float?.pauseBehavior || "HOLD",
            connectionTimeoutMs: this.repository.get<number>("connectionTimeoutMs") || 10_000,
            stallTimeoutMs: this.repository.get<number>("stallTimeoutMs") || 60_000,
            progressPersistBytes: this.repository.get<number>("progressPersistBytes") || 256 * 1024,
            progressPersistIntervalMs: this.repository.get<number>("progressPersistIntervalMs") || 1_000,
            maxBatchSize: this.repository.get<number>("maxBatchSize") || 1_000,
            userAgent: this.repository.get<string>("userAgent") || "Fletch-Downloader/3.3",
            uiScale: this.repository.get<number>("uiScale") || 100,
            reduceMotion: this.repository.get<boolean>("reduceMotion") || false,
            showFullUrls: this.repository.get<boolean>("showFullUrls") ?? false,
            confirmFileDeletion: this.repository.get<boolean>("confirmFileDeletion") ?? true,
        };
        fs.mkdirSync(current.downloadDirectory, {recursive: true});
        this.value = current;
        this.syncFloatQueue();
        this.persist(current);
        return this.get();
    }

    get(): AppSettings {
        return {...this.value};
    }

    update(input: Partial<AppSettings>): AppSettings {
        const next = {...this.value, defaultQueueId: "float"};
        if (input.downloadDirectory !== undefined) {
            const target = path.resolve(String(input.downloadDirectory).trim());
            fs.mkdirSync(target, {recursive: true});
            fs.accessSync(target, fs.constants.R_OK | fs.constants.W_OK);
            next.downloadDirectory = target;
        }
        if (input.globalMaxConcurrent !== undefined) {
            next.globalMaxConcurrent = boundedInteger(input.globalMaxConcurrent, next.globalMaxConcurrent, 1, 64);
        }
        if (input.pageSize !== undefined) {
            next.pageSize = boundedInteger(input.pageSize, next.pageSize, 10, 100);
        }
        if (input.floatMaxConcurrent !== undefined) {
            next.floatMaxConcurrent = boundedInteger(input.floatMaxConcurrent, next.floatMaxConcurrent, 1, 32);
        }
        if (input.floatDefaultChunkCount !== undefined) {
            next.floatDefaultChunkCount = boundedInteger(input.floatDefaultChunkCount, next.floatDefaultChunkCount, 1, 16);
        }
        if (input.floatDefaultDirectory !== undefined) {
            next.floatDefaultDirectory = normalizeDirectory(input.floatDefaultDirectory);
        }
        if (input.floatPauseBehavior !== undefined) {
            if (!(["HOLD", "RELEASE"] as string[]).includes(input.floatPauseBehavior)) throw new Error("Invalid Float Queue pause behavior");
            next.floatPauseBehavior = input.floatPauseBehavior;
        }
        if (input.connectionTimeoutMs !== undefined) next.connectionTimeoutMs = boundedInteger(input.connectionTimeoutMs, next.connectionTimeoutMs, 1_000, 120_000);
        if (input.stallTimeoutMs !== undefined) next.stallTimeoutMs = boundedInteger(input.stallTimeoutMs, next.stallTimeoutMs, 5_000, 600_000);
        if (input.progressPersistBytes !== undefined) next.progressPersistBytes = boundedInteger(input.progressPersistBytes, next.progressPersistBytes, 64 * 1024, 16 * 1024 * 1024);
        if (input.progressPersistIntervalMs !== undefined) next.progressPersistIntervalMs = boundedInteger(input.progressPersistIntervalMs, next.progressPersistIntervalMs, 250, 30_000);
        if (input.maxBatchSize !== undefined) next.maxBatchSize = boundedInteger(input.maxBatchSize, next.maxBatchSize, 1, 10_000);
        if (input.userAgent !== undefined) next.userAgent = String(input.userAgent).trim().slice(0, 200) || "Fletch-Downloader/3.3";
        if (input.uiScale !== undefined) next.uiScale = boundedInteger(input.uiScale, next.uiScale, 85, 130);
        if (input.reduceMotion !== undefined) next.reduceMotion = Boolean(input.reduceMotion);
        if (input.showFullUrls !== undefined) next.showFullUrls = Boolean(input.showFullUrls);
        if (input.confirmFileDeletion !== undefined) next.confirmFileDeletion = Boolean(input.confirmFileDeletion);
        this.value = next;
        this.syncFloatQueue();
        this.persist(next);
        return this.get();
    }

    private syncFloatQueue(): void {
        const float = this.queues.get("float");
        if (!float) throw new Error("Built-in Float Queue is missing");
        this.queues.update("float", {
            maxConcurrent: this.value.floatMaxConcurrent,
            defaultChunkCount: this.value.floatDefaultChunkCount,
            defaultDirectory: this.value.floatDefaultDirectory,
            pauseBehavior: this.value.floatPauseBehavior,
            enabled: true,
            scheduleEnabled: false,
        }, true);
    }

    private persist(value: AppSettings): void {
        for (const [key, setting] of Object.entries(value)) this.repository.set(key, setting);
    }
}
