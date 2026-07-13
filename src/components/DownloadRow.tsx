import {memo} from "react";
import {ChevronDown, ChevronUp, CirclePlay, Info, Pause, Play, Trash2, Unlink, Unlock} from "lucide-react";
import type {DownloadRecord} from "../types/models";
import {formatBytes, formatDate, formatSpeed, percent} from "../lib/format";
import {StatusBadge} from "./StatusBadge";
import {FileTypeIcon} from "./FileTypeIcon";

export const DownloadRow = memo(function DownloadRow({
                                                         item,
                                                         detail,
                                                         expanded,
                                                         onExpand,
                                                         onStart,
                                                         onPause,
                                                         onRelease,
                                                         onInfo,
                                                         onRemove
                                                     }: {
    item: DownloadRecord;
    detail: DownloadRecord | null;
    expanded: boolean;
    onExpand: () => void;
    onStart: () => void;
    onPause: () => void;
    onRelease: () => void;
    onInfo: () => void;
    onRemove: (deleteFile: boolean) => void;
}) {
    const progress = percent(item.downloadedSize, item.totalSize);
    const speed = (item as any).speed as number | undefined;
    const canStart = ["PARKED", "PAUSED", "FLOATING", "ERROR", "SCHEDULED"].includes(item.status);
    const canPause = ["DOWNLOADING", "QUEUED"].includes(item.status);
    return <div className={`download-row ${expanded ? "expanded" : ""}`}>
        <div className="file-cell">
            <FileTypeIcon filename={item.filename}/>
            <div className="file-copy">
                <button className="file-name-button" title="Open download information"
                        onClick={onInfo}>{item.filename}</button>
                <span title={item.url}>{item.url}</span><small>{item.directory || "Download root"}</small></div>
        </div>
        <div className="queue-cell"><span
            className="cell-label">Queue</span><b>{item.queueName}</b><small>{item.chunkCount} connection{item.chunkCount === 1 ? "" : "s"}</small>
        </div>
        <div className="status-cell"><span className="cell-label">State</span><StatusBadge
            status={item.status}/>{item.status === "SCHEDULED" && <small>{formatDate(item.scheduledAt)}</small>}</div>
        <div className="progress-cell">
            <div className="progress-heading">
                <span><b>{progress}%</b> · {formatBytes(item.downloadedSize)} of {formatBytes(item.totalSize)}</span>
                <button className={expanded ? "active" : ""} onClick={onExpand}
                        title="Show progress for each connection">{expanded ? <ChevronUp/> :
                    <ChevronDown/>}<span>Parts</span></button>
            </div>
            <div className={`progress-track main-progress ${item.totalSize === null ? "indeterminate" : ""}`}><i
                style={{width: `${progress}%`}}/></div>
            {expanded && <div className="chunk-progress-list">
                {!detail ? <small>Loading connection progress…</small>
                    : !detail.chunks?.length ? <small>Parts are allocated when this download starts.</small>
                        : detail.chunks.map((chunk) => {
                            const total = chunk.endByte === null ? null : chunk.endByte - chunk.startByte + 1;
                            const value = percent(chunk.downloadedBytes, total);
                            return <div className="chunk-line" key={chunk.id}
                                        title={`Part ${chunk.index + 1}: ${formatBytes(chunk.downloadedBytes)} of ${formatBytes(total)}`}>
                                <span>{chunk.index + 1}</span>
                                <div className="progress-track"><i style={{width: `${value}%`}}/></div>
                                <b>{value}%</b>
                            </div>;
                        })}
            </div>}
        </div>
        <div className="speed-cell"><span
            className="cell-label">Transfer</span><strong>{item.status === "DOWNLOADING" ? formatSpeed(speed) : item.status === "COMPLETED" ? "Completed" : "—"}</strong><small>{item.totalSize === null ? "Size pending" : formatBytes(item.totalSize)}</small>
        </div>
        <div className="row-actions">
            {canPause && <button className="action-button pause" title="Pause download" onClick={onPause}>
                <Pause/><span>Pause</span></button>}
            {canStart && <button className="action-button start"
                                 title={item.status === "FLOATING" ? "Resume held download" : "Start or resume download"}
                                 onClick={onStart}>{item.status === "ERROR" ? <CirclePlay/> :
                <Play/>}<span>{item.status === "ERROR" ? "Retry" : "Start"}</span></button>}
            {item.status === "FLOATING" &&
                <button className="icon-button warning" title="Release reserved slot and remain paused"
                        onClick={onRelease}><Unlock/></button>}
            <button className="icon-button" title="Download information" onClick={onInfo}><Info/></button>
            <button className="icon-button" title="Remove from list and keep file" onClick={() => onRemove(false)}>
                <Unlink/></button>
            <button className="icon-button danger" title="Remove from list and delete file"
                    onClick={() => onRemove(true)}><Trash2/></button>
        </div>
    </div>;
});
