import {useState} from "react";
import {
    ArchiveRestore,
    ArrowLeft,
    CalendarClock,
    CircleDot,
    Plus,
    Repeat2,
    Settings2,
    TimerReset,
    Trash2
} from "lucide-react";
import type {DownloadQueue} from "../../types/models";
import {api} from "../../lib/api";
import {ConfirmDialog, type ConfirmRequest} from "../ConfirmDialog";
import {Modal} from "../Modal";

const days = [[0, "Sun"], [1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"]] as const;
const localDateTime = (value: number | null) => {
    if (!value) return "";
    const date = new Date(value - new Date(value).getTimezoneOffset() * 60_000);
    return date.toISOString().slice(0, 16);
};
const timestamp = (value: string) => value ? new Date(value).getTime() : null;

function QueueForm({initial, onBack, onSaved, onError}: {
    initial: DownloadQueue;
    onBack: () => void;
    onSaved: (queue: DownloadQueue) => void;
    onError: (message: string) => void;
}) {
    const [queue, setQueue] = useState(initial);
    const [busy, setBusy] = useState(false);
    const patch = (value: Partial<DownloadQueue>) => setQueue((current) => ({...current, ...value}));
    const save = async () => {
        setBusy(true);
        try {
            onSaved(await api.updateQueue(queue.id, queue));
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    };
    return <div className="queue-settings-view">
        <div className="queue-settings-title">
            <button className="icon-button" onClick={onBack}><ArrowLeft/></button>
            <div><span>Queue settings</span><h3>{queue.name}</h3></div>
            <label className="toggle"><input type="checkbox" checked={queue.enabled}
                                             onChange={(event) => patch({enabled: event.target.checked})}/><i/><span>{queue.enabled ? "Enabled" : "Disabled"}</span></label>
        </div>
        <div className="settings-sections">
            <section>
                <div className="section-heading"><Settings2/>
                    <div><h4>Queue lifecycle</h4><p>Choose whether this is a one-time batch or a reusable recurring
                        destination.</p></div>
                </div>
                <div className="queue-kind-picker">
                    <button className={queue.kind === "SESSION" ? "active" : ""} onClick={() => patch({
                        kind: "SESSION",
                        scheduleEnabled: false,
                        sessionStartAt: null,
                        sessionEndAt: null
                    })}><TimerReset/><span><b>Session Queue</b><small>One-time batch. It archives after all work
                        finishes and can be revived later.</small></span></button>
                    <button className={queue.kind === "ROUTINE" ? "active" : ""} onClick={() => patch({
                        kind: "ROUTINE",
                        scheduleEnabled: false,
                        sessionStartAt: null,
                        sessionEndAt: null
                    })}><Repeat2/><span><b>Routine Queue</b><small>Reusable queue for ongoing or weekly recurring
                        downloads.</small></span></button>
                </div>
            </section>
            <section>
                <div className="section-heading"><Settings2/>
                    <div><h4>Download behavior</h4><p>Choose where this queue writes and how much work it may run at
                        once.</p></div>
                </div>
                <div className="form-grid">
                    <label className="field span-2"><span>Queue name</span><input value={queue.name}
                                                                                  onChange={(event) => patch({name: event.target.value})}/><small>A
                        clear name shown in the sidebar and Add Downloads dialog.</small></label>
                    <label className="field"><span>Active files</span><input type="number" min="1" max="32"
                                                                             value={queue.maxConcurrent}
                                                                             onChange={(event) => patch({maxConcurrent: Number(event.target.value)})}/><small>Maximum
                        files downloaded simultaneously.</small></label>
                    <label className="field"><span>Connections per file</span><input type="number" min="1" max="16"
                                                                                     value={queue.defaultChunkCount}
                                                                                     onChange={(event) => patch({defaultChunkCount: Number(event.target.value)})}/><small>Used
                        only when byte ranges are supported.</small></label>
                    <label className="field span-2"><span>Default relative folder</span><input
                        value={queue.defaultDirectory}
                        onChange={(event) => patch({defaultDirectory: event.target.value})}
                        placeholder="For example: videos/nightly"/><small>Relative to the application download
                        root.</small></label>
                    <label className="field span-2"><span>When an active file is paused</span><select
                        value={queue.pauseBehavior}
                        onChange={(event) => patch({pauseBehavior: event.target.value as any})}>
                        <option value="HOLD">Hold its slot — do not start the next file</option>
                        <option value="RELEASE">Release its slot — allow the next file</option>
                    </select></label>
                </div>
            </section>
            <section>
                <div className="section-heading"><CalendarClock/>
                    <div><h4>{queue.kind === "SESSION" ? "One-time session window" : "Recurring routine window"}</h4>
                        <p>{queue.kind === "SESSION" ? "Start once at an exact date and stop at an exact deadline." : "Run on selected weekdays inside a reusable time window."}</p>
                    </div>
                    <label className="toggle"><input type="checkbox" checked={queue.scheduleEnabled}
                                                     onChange={(event) => patch({scheduleEnabled: event.target.checked})}/><i/><span>{queue.scheduleEnabled ? "Scheduled" : "Any time"}</span></label>
                </div>
                {queue.scheduleEnabled && queue.kind === "SESSION" && <div className="schedule-fields">
                    <div className="form-grid">
                        <label className="field"><span>Session starts</span><input type="datetime-local"
                                                                                   value={localDateTime(queue.sessionStartAt)}
                                                                                   onChange={(event) => patch({sessionStartAt: timestamp(event.target.value)})}/><small>Fletch
                            must be running at this moment for automatic start.</small></label>
                        <label className="field"><span>Session stops</span><input type="datetime-local"
                                                                                  value={localDateTime(queue.sessionEndAt)}
                                                                                  onChange={(event) => patch({sessionEndAt: timestamp(event.target.value)})}/><small>Scheduled
                            work is paused at this deadline.</small></label>
                    </div>
                    <p className="schedule-note">If Fletch starts after the beginning, this queue becomes “Missed
                        window” and never auto-starts. Use <b>Run window</b> to use only the remaining time, or <b>Run
                            now</b> to remove the one-time schedule and bypass its deadline.</p></div>}
                {queue.scheduleEnabled && queue.kind === "ROUTINE" && <div className="schedule-fields">
                    <div className="form-grid"><label className="field"><span>Window starts</span><input type="time"
                                                                                                         value={queue.scheduleStart}
                                                                                                         onChange={(event) => patch({scheduleStart: event.target.value})}/></label><label
                        className="field"><span>Window stops</span><input type="time" value={queue.scheduleEnd}
                                                                          onChange={(event) => patch({scheduleEnd: event.target.value})}/></label>
                    </div>
                    <div className="day-picker"><span>Active days</span>
                        <div>{days.map(([value, label]) => <button key={value}
                                                                   className={queue.scheduleDays.includes(value) ? "active" : ""}
                                                                   onClick={() => patch({scheduleDays: queue.scheduleDays.includes(value) ? queue.scheduleDays.filter((day) => day !== value) : [...queue.scheduleDays, value].sort()})}>{label}</button>)}</div>
                    </div>
                    <p className="schedule-note">Routine schedules survive manual controls. Stop skips the current
                        occurrence; the next matching start still runs. Overnight windows such as 22:00–06:00 are
                        supported.</p>
                </div>}
            </section>
        </div>
        <footer className="modal-actions">
            <button className="button quiet" onClick={onBack}>Back to queues</button>
            <button disabled={busy} className="button primary"
                    onClick={() => void save()}>{busy ? "Applying…" : "Save and apply now"}</button>
        </footer>
    </div>;
}

export function QueuesDialog({initial, initiallySelected, onClose, onChanged, onOpenMainSettings, onError}: {
    initial: DownloadQueue[];
    initiallySelected?: DownloadQueue | null;
    onClose: () => void;
    onChanged: (queues: DownloadQueue[]) => void;
    onOpenMainSettings: () => void;
    onError: (message: string) => void;
}) {
    const [queues, setQueues] = useState(initial);
    const [selected, setSelected] = useState<DownloadQueue | null>(initiallySelected || null);
    const [pendingDelete, setPendingDelete] = useState<DownloadQueue | null>(null);
    const reload = async (selectId?: string) => {
        const next = await api.getQueues();
        setQueues(next);
        onChanged(next);
        if (selectId) setSelected(next.find((queue) => queue.id === selectId) || null);
    };
    const add = async () => {
        try {
            const created = await api.createQueue({
                name: `New routine ${queues.filter((q) => !q.builtIn).length + 1}`,
                maxConcurrent: 1,
                defaultChunkCount: 4,
                defaultDirectory: "",
                pauseBehavior: "HOLD",
                enabled: true,
                scheduleEnabled: false,
                scheduleStart: "00:00",
                scheduleEnd: "23:59",
                scheduleDays: [0, 1, 2, 3, 4, 5, 6],
                kind: "ROUTINE",
                sessionStartAt: null,
                sessionEndAt: null
            });
            await reload(created.id);
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        }
    };
    const remove = async () => {
        if (!pendingDelete) return;
        try {
            await api.deleteQueue(pendingDelete.id);
            setPendingDelete(null);
            await reload();
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        }
    };
    const revive = async (queue: DownloadQueue) => {
        try {
            await api.reviveQueue(queue.id);
            await reload(queue.id);
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        }
    };
    const request: ConfirmRequest | null = pendingDelete ? {
        title: "Delete empty queue?",
        message: `Delete “${pendingDelete.name}”?`,
        detail: "Queues with download history cannot be deleted. Session Queues archive automatically so their history remains traceable.",
        confirmLabel: "Delete queue",
        tone: "danger"
    } : null;

    return <><Modal title="Download queues"
                    subtitle="Session Queues archive after one batch; Routine Queues remain available for recurring work."
                    onClose={onClose} wide>
        <div className="modal-body queue-manager">
            {selected && !selected.builtIn && selected.runtimeState !== "ARCHIVED" ?
                <QueueForm key={`${selected.id}-${selected.updatedAt}`} initial={selected}
                           onBack={() => setSelected(null)} onError={onError}
                           onSaved={async (queue) => reload(queue.id)}/> : <>
                    <div className="queue-manager-intro">
                        <div><h3>Design a queue for the job</h3><p>Use a Session Queue for a finite batch and a Routine
                            Queue for reusable or weekly work.</p></div>
                        <button className="button primary" onClick={() => void add()}><Plus/>Create queue</button>
                    </div>
                    <div className="queue-card-grid">{queues.map((queue) => <article
                        className={`queue-card ${queue.builtIn ? "built-in" : ""} ${queue.runtimeState === "ARCHIVED" ? "archived" : ""}`}
                        key={queue.id}>
                        <div className="queue-card-icon">{queue.builtIn ? <CircleDot/> : queue.kind === "SESSION" ?
                            <TimerReset/> : <Repeat2/>}</div>
                        <div className="queue-card-title">
                            <div><h3>{queue.name}</h3>
                                <span>{queue.builtIn ? "Built-in fallback" : queue.kind === "SESSION" ? "Session Queue" : "Routine Queue"}</span>
                            </div>
                            {queue.scheduleEnabled && <em><CalendarClock/>Scheduled</em>}</div>
                        <p>{queue.builtIn ? "Receives links when no queue is specified." : queue.runtimeState === "ARCHIVED" ? `Archived after ${queue.completedCount || 0} completed file${queue.completedCount === 1 ? "" : "s"}.` : `${queue.pendingCount || 0} pending · ${queue.maxConcurrent} active limit · ${queue.defaultDirectory || "download root"}.`}</p>
                        <footer>{queue.runtimeState === "ARCHIVED" ?
                            <button className="button quiet" onClick={() => void revive(queue)}><ArchiveRestore/>Revive
                                session</button> : <button className="button quiet"
                                                           onClick={() => queue.builtIn ? onOpenMainSettings() : setSelected(queue)}>
                                <Settings2/>{queue.builtIn ? "Application settings" : "Configure queue"}
                            </button>}{!queue.builtIn && queue.runtimeState !== "ARCHIVED" &&
                            <button className="icon-button danger" title="Delete empty queue"
                                    onClick={() => setPendingDelete(queue)}><Trash2/></button>}</footer>
                    </article>)}</div>
                    <footer className="modal-actions"><span className="modal-hint">Archived Session Queues keep history
                        and can be revived without losing attribution.</span>
                        <button className="button primary" onClick={onClose}>Done</button>
                    </footer>
                </>}
        </div>
    </Modal>{request &&
        <ConfirmDialog request={request} onCancel={() => setPendingDelete(null)} onConfirm={() => void remove()}/>}</>;
}
