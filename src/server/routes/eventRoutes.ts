import {Router} from "express";
import {RealtimeHub} from "../services/realtimeHub";

export function createEventRoutes(hub: RealtimeHub): Router {
    const router = Router();
    router.get("/events", (req, res) => {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders();
        const remove = hub.addClient(res);
        req.on("close", remove);
    });
    return router;
}
