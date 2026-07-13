import {CalendarArrowUp, Pause, Play, RotateCcw, Square} from "lucide-react";
import {useState} from "react";
import type {DownloadQueue} from "../types/models";
import {api} from "../lib/api";
import {ConfirmDialog, type ConfirmRequest} from "./ConfirmDialog";

export function QueueControls({queue, onChanged, onError}: {
    queue: DownloadQueue; onChanged: () => void; onError: (message: string) => void;
}) {
    const [confirm, setConfirm] = useState<{ request: ConfirmRequest; action: () => Promise<any> } | null>(null);
    const [busy, setBusy] = useState(false);
    const hasWork = (queue.pendingCount || 0) > 0;
    const sessionWindowOpen = queue.kind === "SESSION" && queue.sessionStartAt !== null && queue.sessionEndAt !== null && Date.now() >= queue.sessionStartAt && Date.now() < queue.sessionEndAt;
    const act = async (action: () => Promise<any>) => {
        setBusy(true);
        try {
            await action();
            setConfirm(null);
            onChanged();
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    };
    const runNow = () => {
        if (queue.kind === "SESSION" && queue.scheduleEnabled) {
            setConfirm({
                request: {
                    title: "Run Session Queue now?",
                    message: "This changes the session into a manual run.",
                    detail: "Its one-time start and stop schedule will be removed. The queue will ignore time boundaries and archive after all files finish.",
                    confirmLabel: "Run now and remove schedule",
                    tone: "warning"
                },
                action: () => api.runQueue(queue.id, "override"),
            });
        } else void act(() => api.runQueue(queue.id, "override"));
    };
    const stop = () => {
        if (queue.kind === "SESSION" && queue.scheduleEnabled) {
            setConfirm({
                request: {
                    title: "Stop this Session Queue?",
                    message: "Stopping ends its one-time schedule.",
                    detail: "Pending files remain in the queue, but the start and stop times are removed. You can manually run it later.",
                    confirmLabel: "Stop and remove schedule",
                    tone: "danger"
                },
                action: () => api.stopQueue(queue.id),
            });
        } else void act(() => api.stopQueue(queue.id));
    };

    if (queue.runtimeState === "ARCHIVED") return <div className="queue-controls"><span
        className="queue-runtime archived">Archived session</span>
        <button className="queue-control primary" onClick={() => void act(() => api.reviveQueue(queue.id))}><RotateCcw/>Revive
        </button>
    </div>;
    return <>
        <div className="queue-controls">
            <span
                className={`queue-runtime ${queue.runtimeState.toLowerCase()}`}>{queue.runtimeState === "STALE" ? "Missed window" : queue.runtimeState.toLowerCase()}</span>
            {sessionWindowOpen && (queue.runtimeState === "STALE" || queue.runtimeState === "PAUSED") && queue.scheduleEnabled &&
                <button disabled={!hasWork || busy} className="queue-control window"
                        title="Run only for the time remaining in this session window"
                        onClick={() => void act(() => api.runQueue(queue.id, "window"))}><CalendarArrowUp/>Run window
                </button>}
            {queue.runtimeState !== "RUNNING" && <button disabled={!hasWork || busy} className="queue-control primary"
                                                         title={queue.kind === "ROUTINE" ? "Run now; recurring schedule is preserved" : "Run now until this queue is drained"}
                                                         onClick={runNow}><Play
                fill="currentColor"/>{queue.runtimeState === "PAUSED" ? "Resume now" : "Run now"}</button>}
            {queue.runtimeState === "RUNNING" && <button disabled={!hasWork || busy} className="queue-control"
                                                         title="Pause all active files and keep the queue state"
                                                         onClick={() => void act(() => api.pauseQueue(queue.id))}><Pause
                fill="currentColor"/>Pause</button>}
            <button disabled={!hasWork || busy || queue.runtimeState === "STOPPED"} className="queue-control danger"
                    title={queue.kind === "ROUTINE" ? "Stop this occurrence; the next recurring start remains scheduled" : "Stop and remove the one-time schedule"}
                    onClick={stop}><Square fill="currentColor"/>Stop
            </button>
            <span className="queue-work-count">{queue.pendingCount || 0} pending
                · {queue.activeCount || 0} active</span>
        </div>
        {confirm && <ConfirmDialog request={confirm.request} busy={busy} onCancel={() => setConfirm(null)}
                                   onConfirm={() => void act(confirm.action)}/>}
    </>;
}
