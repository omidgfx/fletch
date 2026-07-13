import type {DownloadStatus} from "./models";

export type AddAction = "start" | "queue";

export interface CreateDownloadsPayload {
    urls?: string[];
    text?: string;
    url?: string;
    items?: Array<{ url: string; filename?: string; directory?: string }>;
    queueId?: string;
    action?: AddAction;
    scheduledAt?: string | number | null;
    directory?: string;
    filename?: string;
    chunkCount?: number;
    priority?: number;
}

export interface DownloadFilters {
    page: number;
    pageSize: number;
    search?: string;
    status?: DownloadStatus | "ACTIVE" | "FINISHED" | "ALL";
    queueId?: string;
}
