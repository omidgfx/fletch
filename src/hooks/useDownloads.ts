import {useCallback, useEffect, useState} from "react";
import {api} from "../lib/api";
import type {DownloadFilters} from "../types/api";
import type {DownloadPage, ProgressPayload} from "../types/models";

const emptyPage: DownloadPage = {items: [], page: 1, pageSize: 30, total: 0, pageCount: 1};

export function useDownloads(initialPageSize = 30) {
    const [filters, setFilters] = useState<DownloadFilters>({page: 1, pageSize: initialPageSize, status: "ALL"});
    const [data, setData] = useState<DownloadPage>(emptyPage);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        try {
            const result = await api.listDownloads(filters);
            setData(result);
            if (result.page !== filters.page) setFilters((value) => ({...value, page: result.page}));
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const patchProgress = useCallback((progress: ProgressPayload) => {
        setData((current) => ({
            ...current,
            items: current.items.map((item) => item.id === progress.downloadId
                ? {
                    ...item,
                    downloadedSize: progress.downloadedBytes,
                    totalSize: progress.totalSize ?? item.totalSize,
                    status: "DOWNLOADING",
                    speed: progress.speed
                } as any
                : item),
        }));
    }, []);

    const patchStatus = useCallback((id: string, status: any) => {
        setData((current) => ({
            ...current,
            items: current.items.map((item) => item.id === id ? {...item, status} : item)
        }));
    }, []);

    return {data, loading, filters, setFilters, refresh, patchProgress, patchStatus};
}
