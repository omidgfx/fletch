import type {DownloadStatus} from "../types/models";

const labels: Record<DownloadStatus, string> = {
    QUEUED: "Queued", PARKED: "Later", SCHEDULED: "Scheduled", DOWNLOADING: "Downloading",
    FLOATING: "Slot held", PAUSED: "Paused", COMPLETED: "Complete", ERROR: "Error",
};

export function StatusBadge({status}: { status: DownloadStatus }) {
    return <span className={`status status-${status.toLowerCase()}`}><i/>{labels[status]}</span>;
}
