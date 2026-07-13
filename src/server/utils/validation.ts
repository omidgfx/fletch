export function boundedInteger(value: unknown, fallback: number, min: number, max: number): number {
    const parsed = Number.parseInt(String(value ?? ""), 10);
    return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
}

export function nonEmptyString(value: unknown, field: string, maxLength = 100): string {
    const text = String(value ?? "").trim();
    if (!text) throw new Error(`${field} is required`);
    if (text.length > maxLength) throw new Error(`${field} is too long`);
    return text;
}
