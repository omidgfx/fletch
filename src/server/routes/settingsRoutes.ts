import {Router} from "express";
import {QueueManager} from "../services/queueManager";
import {SettingsService} from "../services/settingsService";

export function createSettingsRoutes(settings: SettingsService, queueManager: QueueManager): Router {
    const router = Router();
    router.get("/settings", (_req, res) => res.json(settings.get()));
    router.put("/settings", (req, res, next) => {
        try {
            const updated = settings.update(req.body || {});
            queueManager.reconfigure();
            res.json(updated);
        } catch (error) {
            next(error);
        }
    });
    return router;
}
