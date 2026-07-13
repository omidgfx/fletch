export const now = (): number => Date.now();

export function parseSchedule(value: unknown): number | null {
    if (value === null || value === undefined || value === "") return null;
    const timestamp = typeof value === "number" ? value : new Date(String(value)).getTime();
    if (!Number.isFinite(timestamp)) throw new Error("Invalid scheduledAt value");
    return timestamp;
}
