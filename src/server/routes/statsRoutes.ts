import {Router} from "express";
import {StatsRepository} from "../repositories/statsRepository";
import {QueueManager} from "../services/queueManager";

export function createStatsRoutes(stats: StatsRepository, queueManager: QueueManager): Router {
    const router = Router();
    router.get("/stats", (_req, res) => {
        res.json({...stats.get(), ...queueManager.snapshot()});
    });
    router.get("/time", (_req, res) => {
        const now = new Date();
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        res.json({
            timestamp: now.getTime(),
            iso: now.toISOString(),
            timezone,
            jalaliDate: new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
                year: "numeric",
                month: "long",
                day: "numeric",
                weekday: "long",
                timeZone: timezone
            }).format(now),
            localTime: new Intl.DateTimeFormat("fa-IR", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
                timeZone: timezone
            }).format(now),
        });
    });
    return router;
}
