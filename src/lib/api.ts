import type {CreateDownloadsPayload, DownloadFilters} from "../types/api";
import type {AppSettings, DownloadPage, DownloadQueue, DownloadRecord, LifetimeStats} from "../types/models";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, init);
    const body = await response.json().catch(() => ({}));
    if (!response.ok && response.status !== 207) throw new Error(body.error || `Request failed (${response.status})`);
    return body as T;
}

const json = (method: string, body?: unknown): RequestInit => ({
    method,
    headers: {"Content-Type": "application/json"},
    body: body === undefined ? undefined : JSON.stringify(body),
});

export const api = {
    listDownloads(filters: DownloadFilters): Promise<DownloadPage> {
        const query = new URLSearchParams({page: String(filters.page), pageSize: String(filters.pageSize)});
        if (filters.search) query.set("search", filters.search);
        if (filters.status && filters.status !== "ALL") query.set("status", filters.status);
        if (filters.queueId) query.set("queueId", filters.queueId);
        return request(`/api/downloads?${query}`);
    },
    getDownload: (id: string) => request<DownloadRecord>(`/api/downloads/${id}`),
    createDownloads: (payload: CreateDownloadsPayload) => request<any>("/api/v3/downloads", json("POST", payload)),
    start: (id: string) => request(`/api/downloads/${id}/start`, {method: "POST"}),
    pause: (id: string, release = false) => request(`/api/downloads/${id}/pause${release ? "?release=true" : ""}`, {method: "POST"}),
    release: (id: string) => request(`/api/downloads/${id}/release`, {method: "POST"}),
    stop: (id: string) => request(`/api/downloads/${id}/stop`, {method: "POST"}),
    remove: (id: string, deleteFile = false) => request(`/api/downloads/${id}?deleteFile=${deleteFile}`, {method: "DELETE"}),
    clearList: (scope: "completed" | "terminal" | "all", deleteFiles = false) => request("/api/downloads/clear/list", json("POST", {
        scope,
        deleteFiles
    })),
    getStats: () => request<LifetimeStats>("/api/stats"),
    getServerTime: () => request<{
        timestamp: number;
        iso: string;
        timezone: string;
        jalaliDate: string;
        localTime: string
    }>("/api/time"),
    getSettings: () => request<AppSettings>("/api/settings"),
    saveSettings: (settings: AppSettings) => request<AppSettings>("/api/settings", json("PUT", settings)),
    getQueues: () => request<DownloadQueue[]>("/api/queues"),
    createQueue: (queue: Partial<DownloadQueue>) => request<DownloadQueue>("/api/queues", json("POST", queue)),
    updateQueue: (id: string, queue: Partial<DownloadQueue>) => request<DownloadQueue>(`/api/queues/${id}`, json("PUT", queue)),
    deleteQueue: (id: string) => request(`/api/queues/${id}`, {method: "DELETE"}),
    runQueue: (id: string, mode: "override" | "window" = "override") => request<DownloadQueue>(`/api/queues/${id}/run`, json("POST", {mode})),
    pauseQueue: (id: string) => request<DownloadQueue>(`/api/queues/${id}/pause`, {method: "POST"}),
    stopQueue: (id: string) => request<DownloadQueue>(`/api/queues/${id}/stop`, {method: "POST"}),
    reviveQueue: (id: string) => request<DownloadQueue>(`/api/queues/${id}/revive`, {method: "POST"}),
};
