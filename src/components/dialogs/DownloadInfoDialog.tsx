import {Clock3, Copy, Database, FileDown, Gauge, Link2, MapPin, Pause, Play, Square, TimerReset} from "lucide-react";
import {useEffect, useState} from "react";
import type {DownloadRecord} from "../../types/models";
import {api} from "../../lib/api";
import {formatBytes, formatDate, formatDuration, formatSpeed, percent} from "../../lib/format";
import {Modal} from "../Modal";
import {StatusBadge} from "../StatusBadge";

export function DownloadInfoDialog({item: initialItem, onClose, onChanged, onError}: {
    item: DownloadRecord;
    onClose: () => void;
    onChanged: () => void;
    onError: (message: string) => void
}) {
    const [item, setItem] = useState(initialItem);
    const [busy, setBusy] = useState(false);
    const [, setClock] = useState(0);
    const liveSpeed = Number((initialItem as any).speed || 0);
    useEffect(() => {
        const timer = window.setInterval(() => {
            setClock((value) => value + 1);
            api.getDownload(initialItem.id).then((next) => setItem(next)).catch(() => undefined);
        }, 1_000);
        return () => window.clearInterval(timer);
    }, [initialItem.id]);
    const control = async (action: () => Promise<any>) => {
        setBusy(true);
        try {
            await action();
            const next = await api.getDownload(item.id);
            setItem(next);
            onChanged()
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error))
        } finally {
            setBusy(false)
        }
    };
    const elapsedMs = item.elapsedMs + (item.status === "DOWNLOADING" && item.lastStartedAt ? Date.now() - item.lastStartedAt : 0);
    const averageSpeed = elapsedMs > 0 ? item.downloadedSize / (elapsedMs / 1000) : 0;
    const estimateSpeed = liveSpeed || averageSpeed;
    const remainingBytes = item.totalSize === null ? null : Math.max(0, item.totalSize - item.downloadedSize);
    const remainingMs = remainingBytes !== null && estimateSpeed > 0 ? remainingBytes / estimateSpeed * 1000 : null;
    const destination = [item.storageRoot.replace(/[\\/]$/, ""), item.directory, item.filename].filter(Boolean).join("/").replace(/\/+/g, "/");
    const progress = percent(item.downloadedSize, item.totalSize);
    const copy = (value: string) => navigator.clipboard?.writeText(value).catch(() => undefined);
    const metrics = [
        [<TimerReset/>, "Active time", formatDuration(elapsedMs), "Time spent transferring; pauses are excluded."],
        [
            <Clock3/>, "Estimated remaining", item.status === "COMPLETED" ? "Finished" : formatDuration(remainingMs), estimateSpeed ? `Based on ${formatSpeed(estimateSpeed)}` : "Waiting for a stable speed sample."],
        [
            <Gauge/>, "Current speed", item.status === "DOWNLOADING" ? formatSpeed(liveSpeed) : "Not active", `Average ${formatSpeed(averageSpeed)}`],
        [<Database/>, "Transferred", formatBytes(item.downloadedSize), `${formatBytes(remainingBytes)} remaining`],
    ] as const;
    return <Modal title="Download information" subtitle="Transfer timing, source, destination, and multipart details."
                  onClose={onClose} wide>
        <div className="modal-body download-info">
            <section className="download-info-hero">
                <div className="info-file-icon"><FileDown/></div>
                <div className="info-file-title"><StatusBadge status={item.status}/><h2>{item.filename}</h2>
                    <p>{item.queueName} · {item.directory || "Download root"}</p></div>
                <div className="info-hero-actions">{item.status !== "DOWNLOADING" && item.status !== "COMPLETED" &&
                    <button disabled={busy} className="button primary"
                            onClick={() => void control(() => api.start(item.id))}><Play fill="currentColor"/>Start
                    </button>}{item.status === "DOWNLOADING" && <button disabled={busy} className="button quiet"
                                                                        onClick={() => void control(() => api.pause(item.id))}>
                    <Pause fill="currentColor"/>Pause</button>}{item.status !== "COMPLETED" &&
                    <button disabled={busy} className="button info-stop-button"
                            onClick={() => void control(() => api.stop(item.id))}><Square fill="currentColor"/>Stop
                    </button>}</div>
                <strong>{progress}%</strong></section>
            <div className="info-main-progress">
                <div>
                    <span>{formatBytes(item.downloadedSize)} of {formatBytes(item.totalSize)}</span><span>{item.chunkCount} connection{item.chunkCount === 1 ? "" : "s"}</span>
                </div>
                <div className="progress-track"><i style={{width: `${progress}%`}}/></div>
            </div>
            {!!item.chunks?.length && <div className="info-chunk-progresses">{item.chunks.map(chunk => {
                const total = chunk.endByte === null ? null : chunk.endByte - chunk.startByte + 1;
                const value = percent(chunk.downloadedBytes, total);
                return <div key={chunk.id}><span><b>Part {chunk.index + 1}</b><em>{value}%</em></span>
                    <div className="progress-track"><i style={{width: `${value}%`}}/></div>
                </div>
            })}</div>}
            <section className="info-metrics">{metrics.map(([icon, label, value, note]) => <article key={label}>
                <span>{icon}</span>
                <div><small>{label}</small><strong>{value}</strong><p>{note}</p></div>
            </article>)}</section>
            <div className="info-columns">
                <section className="info-panel"><h3><Link2/>Source and destination</h3>
                    <dl>
                        <div>
                            <dt>Source URL</dt>
                            <dd><code>{item.url}</code>
                                <button onClick={() => copy(item.url)}><Copy/></button>
                            </dd>
                        </div>
                        <div>
                            <dt>Destination</dt>
                            <dd><code>{destination}</code>
                                <button onClick={() => copy(destination)}><Copy/></button>
                            </dd>
                        </div>
                        <div>
                            <dt>Storage root</dt>
                            <dd>{item.storageRoot}</dd>
                        </div>
                        <div>
                            <dt>Relative folder</dt>
                            <dd>{item.directory || "—"}</dd>
                        </div>
                    </dl>
                </section>
                <section className="info-panel"><h3><Clock3/>Timeline</h3>
                    <dl>
                        <div>
                            <dt>Added</dt>
                            <dd>{formatDate(item.createdAt)}</dd>
                        </div>
                        <div>
                            <dt>First started</dt>
                            <dd>{formatDate(item.startedAt)}</dd>
                        </div>
                        <div>
                            <dt>Last activity</dt>
                            <dd>{formatDate(item.updatedAt)}</dd>
                        </div>
                        <div>
                            <dt>Completed</dt>
                            <dd>{formatDate(item.completedAt)}</dd>
                        </div>
                    </dl>
                </section>
            </div>
            <section className="info-panel technical"><h3><MapPin/>Technical details</h3>
                <div className="technical-grid"><span><small>Task
                    ID</small><code>{item.id}</code></span><span><small>Queue</small><b>{item.queueName}</b></span><span><small>Range
                    support</small><b>{item.supportsRange === null ? "Not probed" : item.supportsRange ? "Supported" : "Unavailable"}</b></span><span><small>Priority</small><b>{item.priority}</b></span><span><small>Total
                    size</small><b>{formatBytes(item.totalSize)}</b></span><span><small>Created
                    parts</small><b>{item.chunks?.length || 0} / {item.chunkCount}</b></span></div>
            </section>
            {item.errorMessage &&
                <section className="info-error"><b>Last error</b><code>{item.errorMessage}</code></section>}
            <section className="info-panel chunks"><h3>Connection map</h3>{!item.chunks?.length ?
                <p>Byte ranges are allocated when the download begins.</p> : <div className="info-chunk-table">
                    <header><span>Part</span><span>Byte range</span><span>Received</span><span>Status</span></header>
                    {item.chunks.map((chunk) => {
                        const size = chunk.endByte === null ? null : chunk.endByte - chunk.startByte + 1;
                        return <div key={chunk.id}>
                            <span>#{chunk.index + 1}</span><code>{chunk.startByte.toLocaleString()} – {chunk.endByte?.toLocaleString() || "EOF"}</code><span>{formatBytes(chunk.downloadedBytes)} / {formatBytes(size)}</span><b>{chunk.status}</b>
                        </div>
                    })}</div>}</section>
            <footer className="modal-actions">
                <button className="button primary" onClick={onClose}>Close information</button>
            </footer>
        </div>
    </Modal>;
}
