import "dotenv/config";
import http from "node:http";
import path from "node:path";
import {createApplication} from "./src/server/app";
import {database} from "./src/server/db/database";
import {DownloadRepository} from "./src/server/repositories/downloadRepository";
import {QueueRepository} from "./src/server/repositories/queueRepository";
import {SettingsRepository} from "./src/server/repositories/settingsRepository";
import {StatsRepository} from "./src/server/repositories/statsRepository";
import {DownloadFactory} from "./src/server/services/downloadFactory";
import {DownloadService} from "./src/server/services/downloadService";
import {QueueManager} from "./src/server/services/queueManager";
import {RealtimeHub} from "./src/server/services/realtimeHub";
import {SchedulerService} from "./src/server/services/schedulerService";
import {SettingsService} from "./src/server/services/settingsService";

async function main(): Promise<void> {
    const processStartedAt = Date.now();
    const major = Number(process.versions.node.split(".")[0]);
    if (major < 22) throw new Error("Fletch v3 requires Node.js 22.13 or newer (built-in SQLite is used)");
    if (process.argv[1]?.endsWith(".cjs")) process.env.NODE_ENV = "production";

    database.initialize(path.resolve(process.env.DB_PATH || "./data/fletch.sqlite"));
    const queues = new QueueRepository();
    queues.ensureDefaults();
    const downloads = new DownloadRepository();
    const settingsRepository = new SettingsRepository();
    const stats = new StatsRepository();
    const settings = new SettingsService(settingsRepository, queues);
    settings.initialize();
    const hub = new RealtimeHub();
    const downloadService = new DownloadService(downloads, hub, settings);
    const queueManager = new QueueManager(downloads, queues, settings, downloadService, hub);
    const scheduler = new SchedulerService(downloads, queues, queueManager, hub, processStartedAt);
    const factory = new DownloadFactory(downloads, queues, settings);

    queueManager.initialize();
    scheduler.initialize();
    const app = await createApplication({
        downloads, queues, stats, factory, queueManager, scheduler, settings, hub,
    });
    const server = http.createServer(app);
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || "0.0.0.0";
    server.listen(port, host, () => {
        console.log(`Fletch Downloader v3 is ready at http://${host}:${port}`);
        console.log(`SQLite: ${path.resolve(process.env.DB_PATH || "./data/fletch.sqlite")}`);
    });

    let closing = false;
    const shutdown = async () => {
        if (closing) return;
        closing = true;
        console.log("Stopping Fletch safely...");
        scheduler.stop();
        await queueManager.shutdown();
        server.close(() => {
            database.close();
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10_000).unref();
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

main().catch((error) => {
    console.error("Fletch failed to start:", error);
    process.exit(1);
});
