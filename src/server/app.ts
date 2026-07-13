import path from "node:path";
import express, {type Express} from "express";
import {createDownloadRoutes} from "./routes/downloadRoutes";
import {createEventRoutes} from "./routes/eventRoutes";
import {createQueueRoutes} from "./routes/queueRoutes";
import {createSettingsRoutes} from "./routes/settingsRoutes";
import {createStatsRoutes} from "./routes/statsRoutes";
import type {DownloadRepository} from "./repositories/downloadRepository";
import type {QueueRepository} from "./repositories/queueRepository";
import type {StatsRepository} from "./repositories/statsRepository";
import type {DownloadFactory} from "./services/downloadFactory";
import type {QueueManager} from "./services/queueManager";
import type {RealtimeHub} from "./services/realtimeHub";
import type {SchedulerService} from "./services/schedulerService";
import type {SettingsService} from "./services/settingsService";
import {errorMessage, HttpError} from "./utils/errors";

interface Dependencies {
    downloads: DownloadRepository;
    queues: QueueRepository;
    stats: StatsRepository;
    factory: DownloadFactory;
    queueManager: QueueManager;
    scheduler: SchedulerService;
    settings: SettingsService;
    hub: RealtimeHub;
}

export async function createApplication(deps: Dependencies): Promise<Express> {
    const app = express();
    app.disable("x-powered-by");
    app.use((req, res, next) => {
        res.setHeader("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type,X-Fletch-Queue,X-Fletch-Action,X-Fletch-Directory,X-Fletch-Chunks");
        if (req.method === "OPTIONS") return res.sendStatus(204);
        next();
    });
    app.use(express.text({type: ["text/plain", "text/uri-list"], limit: "2mb"}));
    app.use(express.json({limit: "2mb"}));

    const api = express.Router();
    api.use(createEventRoutes(deps.hub));
    api.use(createStatsRoutes(deps.stats, deps.queueManager));
    api.use(createSettingsRoutes(deps.settings, deps.queueManager));
    api.use(createQueueRoutes(deps.queues, deps.queueManager, deps.scheduler));
    api.use(createDownloadRoutes(deps));
    app.use("/api", api);
    app.use("/api", (_req, _res, next) => next(new HttpError(404, "API route not found")));

    if (process.env.NODE_ENV !== "production") {
        const moduleName = "vite";
        const vite = await import(moduleName).then((module: any) => module.createServer({
            server: {middlewareMode: true}, appType: "spa",
        }));
        app.use(vite.middlewares);
    } else {
        const runtimeDirectory = typeof __dirname !== "undefined" ? __dirname : path.resolve(process.cwd(), "dist");
        app.use(express.static(runtimeDirectory, {index: false, maxAge: "1h"}));
        app.get("*", (_req, res) => res.sendFile(path.join(runtimeDirectory, "index.html")));
    }

    app.use((error: unknown, _req: any, res: any, _next: any) => {
        const status = error instanceof HttpError ? error.status : 400;
        if (status >= 500) console.error(error);
        res.status(status).json({error: errorMessage(error)});
    });
    return app;
}
