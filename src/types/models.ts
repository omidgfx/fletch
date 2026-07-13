export type DownloadStatus =
    | "QUEUED"
    | "PARKED"
    | "SCHEDULED"
    | "DOWNLOADING"
    | "FLOATING"
    | "PAUSED"
    | "COMPLETED"
    | "ERROR";

export type ChunkStatus = "PENDING" | "ACTIVE" | "DONE" | "ERROR";
export type PauseBehavior = "HOLD" | "RELEASE";
export type QueueKind = "SESSION" | "ROUTINE";
export type QueueRuntimeState = "READY" | "RUNNING" | "PAUSED" | "STOPPED" | "STALE" | "ARCHIVED";
export type QueueRunMode = "AUTO" | "OVERRIDE" | "WINDOW" | null;

export interface ChunkRecord {
    id: string;
    downloadId: string;
    index: number;
    startByte: number;
    endByte: number | null;
    downloadedBytes: number;
    status: ChunkStatus;
}

export interface DownloadRecord {
    id: string;
    url: string;
    filename: string;
    directory: string;
    storageRoot: string;
    totalSize: number | null;
    downloadedSize: number;
    chunkCount: number;
    supportsRange: boolean | null;
    status: DownloadStatus;
    queueId: string;
    queueName?: string;
    priority: number;
    scheduledAt: number | null;
    errorMessage: string | null;
    createdAt: number;
    updatedAt: number;
    completedAt: number | null;
    startedAt: number | null;
    lastStartedAt: number | null;
    elapsedMs: number;
    chunks?: ChunkRecord[];
}

export interface DownloadQueue {
    id: string;
    name: string;
    maxConcurrent: number;
    defaultChunkCount: number;
    defaultDirectory: string;
    pauseBehavior: PauseBehavior;
    enabled: boolean;
    builtIn: boolean;
    scheduleEnabled: boolean;
    scheduleStart: string;
    scheduleEnd: string;
    scheduleDays: number[];
    kind: QueueKind;
    runtimeState: QueueRuntimeState;
    runMode: QueueRunMode;
    sessionStartAt: number | null;
    sessionEndAt: number | null;
    handledWindowKey: string | null;
    activeWindowKey: string | null;
    archivedAt: number | null;
    pendingCount?: number;
    activeCount?: number;
    completedCount?: number;
    createdAt: number;
    updatedAt: number;
}

export interface AppSettings {
    downloadDirectory: string;
    globalMaxConcurrent: number;
    defaultQueueId: string;
    pageSize: number;
    floatMaxConcurrent: number;
    floatDefaultChunkCount: number;
    floatDefaultDirectory: string;
    floatPauseBehavior: PauseBehavior;
    connectionTimeoutMs: number;
    stallTimeoutMs: number;
    progressPersistBytes: number;
    progressPersistIntervalMs: number;
    maxBatchSize: number;
    userAgent: string;
    uiScale: number;
    reduceMotion: boolean;
    showFullUrls: boolean;
    confirmFileDeletion: boolean;
}

export interface LifetimeStats {
    activeThreads: number;
    queuedCount: number;
    floatingCount: number;
    lifetimeCreated: number;
    lifetimeCompleted: number;
    lifetimeFailed: number;
    lifetimeReceivedBytes: number;
    startedAt: number;
}

export interface DownloadPage {
    items: DownloadRecord[];
    page: number;
    pageSize: number;
    total: number;
    pageCount: number;
}

export interface ProgressPayload {
    downloadId: string;
    chunkId: string;
    downloadedBytes: number;
    chunkDownloadedBytes: number;
    totalSize: number | null;
    speed: number;
}
