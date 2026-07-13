export function formatBytes(value: number | null | undefined): string {
    if (value === null || value === undefined) return "—";
    if (value < 1024) return `${value} B`;
    const units = ["KB", "MB", "GB", "TB", "PB"];
    let number = value;
    let index = -1;
    do {
        number /= 1024;
        index += 1;
    } while (number >= 1024 && index < units.length - 1);
    return `${number >= 100 ? number.toFixed(0) : number >= 10 ? number.toFixed(1) : number.toFixed(2)} ${units[index]}`;
}

export const formatSpeed = (value?: number): string => `${formatBytes(value || 0)}/s`;

export function percent(downloaded: number, total: number | null): number {
    return total && total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : 0;
}

export function formatDate(value: number | null): string {
    return value ? new Date(value).toLocaleString() : "—";
}

export function formatDuration(milliseconds: number | null | undefined): string {
    if (milliseconds === null || milliseconds === undefined || !Number.isFinite(milliseconds)) return "—";
    const total = Math.max(0, Math.floor(milliseconds / 1000));
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    if (days) return `${days}d ${hours}h ${minutes}m`;
    if (hours) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}
