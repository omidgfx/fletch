import {type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState} from "react";
import {DownloadCloud, LoaderCircle} from "lucide-react";
import type {DownloadRecord} from "../types/models";
import {api} from "../lib/api";
import {ConfirmDialog, type ConfirmRequest} from "./ConfirmDialog";
import {DownloadRow} from "./DownloadRow";
import {DownloadInfoDialog} from "./dialogs/DownloadInfoDialog";

interface PendingRemoval {
    item: DownloadRecord;
    deleteFile: boolean;
    request: ConfirmRequest
}

export function DownloadTable({items, loading, confirmFileDeletion = true, onChanged, onError}: {
    items: DownloadRecord[];
    loading: boolean;
    confirmFileDeletion?: boolean;
    onChanged: () => void;
    onError: (message: string) => void;
}) {
    const [expanded, setExpanded] = useState<string | null>(null);
    const [detail, setDetail] = useState<DownloadRecord | null>(null);
    const [pending, setPending] = useState<PendingRemoval | null>(null);
    const [removing, setRemoving] = useState(false);
    const [infoItem, setInfoItem] = useState<DownloadRecord | null>(null);
    const [focusedIndex, setFocusedIndex] = useState(0);
    const rowRefs = useRef<Array<HTMLDivElement | null>>([]);

    useEffect(() => {
        if (!expanded) return;
        const refresh = () => api.getDownload(expanded).then(setDetail).catch(() => undefined);
        const timer = window.setInterval(refresh, 900);
        return () => window.clearInterval(timer);
    }, [expanded]);

    const action = async (job: () => Promise<any>) => {
        try {
            await job();
            onChanged();
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        }
    };
    const toggle = async (item: DownloadRecord) => {
        if (expanded === item.id) {
            setExpanded(null);
            setDetail(null);
            return;
        }
        setExpanded(item.id);
        setDetail(null);
        try {
            setDetail(await api.getDownload(item.id));
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        }
    };
    const openInfo = async (item: DownloadRecord) => {
        try {
            const detailed = await api.getDownload(item.id);
            setInfoItem({...detailed, speed: (item as any).speed} as DownloadRecord);
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        }
    };
    const requestRemove = (item: DownloadRecord, deleteFile: boolean) => {
        if (deleteFile && !confirmFileDeletion) {
            void action(() => api.remove(item.id, true));
            return;
        }
        setPending({
            item, deleteFile,
            request: deleteFile ? {
                title: "Delete download and file?", message: `Delete “${item.filename}” from Fletch and from disk?`,
                detail: "This removes both the history record and the finished or partial file. Lifetime statistics remain accurate.",
                confirmLabel: "Delete file", tone: "danger",
            } : {
                title: "Remove from download list?", message: `Remove “${item.filename}” from the Fletch list?`,
                detail: "You can clear history without affecting the file already stored on your device.",
                confirmLabel: "Remove entry", tone: "warning", preservesFile: true,
            },
        });
    };
    const confirmRemove = async () => {
        if (!pending) return;
        setRemoving(true);
        try {
            await api.remove(pending.item.id, pending.deleteFile);
            setPending(null);
            onChanged();
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        } finally {
            setRemoving(false);
        }
    };
    const navigate = (index: number) => {
        const next = Math.max(0, Math.min(items.length - 1, index));
        setFocusedIndex(next);
        rowRefs.current[next]?.focus();
    };
    const keyAction = (event: ReactKeyboardEvent, item: DownloadRecord, index: number) => {
        const interactive = (event.target as HTMLElement).closest("button,input,select,textarea");
        if (interactive && !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        if (event.key === "ArrowDown") {
            event.preventDefault();
            navigate(index + 1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            navigate(index - 1);
        } else if (event.key === "Home") {
            event.preventDefault();
            navigate(0);
        } else if (event.key === "End") {
            event.preventDefault();
            navigate(items.length - 1);
        } else if (event.key === "Enter" || event.key.toLowerCase() === "c") {
            event.preventDefault();
            void toggle(item);
        } else if (event.key === " " || event.key.toLowerCase() === "p") {
            event.preventDefault();
            if (item.status === "DOWNLOADING" || item.status === "QUEUED") void action(() => api.pause(item.id));
            else if (["PARKED", "PAUSED", "FLOATING", "ERROR", "SCHEDULED"].includes(item.status)) void action(() => api.start(item.id));
        } else if (event.key === "Delete") {
            event.preventDefault();
            requestRemove(item, event.shiftKey);
        }
    };

    return <>
        <section className="download-table">
            <header className="table-head"><span>Download</span><span>Destination</span><span>Status</span><span>Progress
                and parts</span><span>Speed</span><span>Controls</span></header>
            {loading && !items.length ?
                <div className="empty"><LoaderCircle className="spin"/><b>Loading your downloads…</b><span>Reading the
                    current page from SQLite.</span></div>
                : !items.length ?
                    <div className="empty"><DownloadCloud/><b>No downloads match this view</b><span>Drop a link anywhere
                        or use Add downloads to begin.</span></div>
                    : items.map((item, index) => <div key={item.id} ref={(node) => {
                        rowRefs.current[index] = node;
                    }} tabIndex={focusedIndex === index ? 0 : -1}
                                                      className="download-row-shell"
                                                      onFocus={() => setFocusedIndex(index)}
                                                      onKeyDown={(event) => keyAction(event, item, index)}
                                                      aria-label={`${item.filename}, ${item.status}`}>
                        <DownloadRow item={item} detail={expanded === item.id ? detail : null}
                                     expanded={expanded === item.id}
                                     onExpand={() => void toggle(item)}
                                     onStart={() => void action(() => api.start(item.id))}
                                     onPause={() => void action(() => api.pause(item.id))}
                                     onRelease={() => void action(() => api.release(item.id))}
                                     onInfo={() => void openInfo(item)}
                                     onRemove={(deleteFile) => requestRemove(item, deleteFile)}/>
                    </div>)}
        </section>
        {pending && <ConfirmDialog request={pending.request} busy={removing} onCancel={() => setPending(null)}
                                   onConfirm={() => void confirmRemove()}/>}
        {infoItem && <DownloadInfoDialog item={infoItem} onClose={() => setInfoItem(null)} onChanged={onChanged}
                                         onError={onError}/>}
    </>;
}
