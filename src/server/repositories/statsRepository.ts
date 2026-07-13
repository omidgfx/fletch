import {database} from "../db/database";

export interface PersistedStats {
    lifetimeCreated: number;
    lifetimeCompleted: number;
    lifetimeFailed: number;
    lifetimeReceivedBytes: number;
    startedAt: number;
}

export class StatsRepository {
    get(): PersistedStats {
        const row = database.prepare("SELECT * FROM statistics WHERE id = 1").get() as any;
        return {
            lifetimeCreated: Number(row?.lifetime_created ?? 0),
            lifetimeCompleted: Number(row?.lifetime_completed ?? 0),
            lifetimeFailed: Number(row?.lifetime_failed ?? 0),
            lifetimeReceivedBytes: Number(row?.lifetime_received_bytes ?? 0),
            startedAt: Number(row?.started_at ?? Date.now()),
        };
    }

    addCreated(count: number): void {
        database.prepare("UPDATE statistics SET lifetime_created = lifetime_created + ? WHERE id = 1").run(count);
    }
}
