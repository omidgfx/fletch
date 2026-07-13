import {database} from "../db/database";

export class SettingsRepository {
    get<T>(key: string): T | null {
        const row = database.prepare("SELECT value FROM settings WHERE key = ?").get(key) as any;
        if (!row) return null;
        return JSON.parse(String(row.value)) as T;
    }

    set(key: string, value: unknown): void {
        database.prepare(`
      INSERT INTO settings(key, value) VALUES(?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(key, JSON.stringify(value));
    }
}
