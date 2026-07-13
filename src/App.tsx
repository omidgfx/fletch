import {useCallback, useEffect, useMemo, useState} from "react";
import {AlertCircle, CheckCircle2, X} from "lucide-react";
import {api} from "./lib/api";
import {useDownloads} from "./hooks/useDownloads";
import {useEventStream} from "./hooks/useEventStream";
import {useLinkDrop} from "./hooks/useLinkDrop";
import {useTheme} from "./hooks/useTheme";
import {useAppRoute} from "./hooks/useAppRoute";
import type {AppSettings, DownloadQueue, LifetimeStats} from "./types/models";
import {AppHeader} from "./components/AppHeader";
import {StatsStrip} from "./components/StatsStrip";
import {QueueSidebar} from "./components/QueueSidebar";
import {DownloadToolbar} from "./components/DownloadToolbar";
import {DownloadTable} from "./components/DownloadTable";
import {Pagination} from "./components/Pagination";
import {QueueControls} from "./components/QueueControls";
import {LinkDropOverlay} from "./components/LinkDropOverlay";
import {MobileNavigationDrawer} from "./components/MobileNavigationDrawer";
import {AddDownloadsDialog} from "./components/dialogs/AddDownloadsDialog";
import {QueuesDialog} from "./components/dialogs/QueuesDialog";
import {ClearListDialog} from "./components/dialogs/ClearListDialog";
import {ThemeDialog} from "./components/dialogs/ThemeDialog";
import {SettingsPage} from "./components/pages/SettingsPage";
import {AboutPage} from "./components/pages/AboutPage";

type Dialog = "add" | "queues" | "clear" | "themes" | null;

interface Toast {
    message: string;
    kind: "success" | "error"
}

export function App() {
    const downloads = useDownloads(30);
    const appearance = useTheme();
    const {route, navigate} = useAppRoute();
    const [settings, setSettings] = useState<AppSettings | null>(null);
    const [queues, setQueues] = useState<DownloadQueue[]>([]);
    const [stats, setStats] = useState<LifetimeStats | null>(null);
    const [dialog, setDialog] = useState<Dialog>(null);
    const [queueTarget, setQueueTarget] = useState<DownloadQueue | null>(null);
    const [droppedText, setDroppedText] = useState("");
    const [addQueueId, setAddQueueId] = useState("");
    const [toast, setToast] = useState<Toast | null>(null);
    const [searchText, setSearchText] = useState("");
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    const notify = useCallback((message: string, kind: Toast["kind"] = "success") => {
        setToast({message, kind});
        window.setTimeout(() => setToast(null), 4200);
    }, []);
    const refreshStats = useCallback(() => api.getStats().then(setStats).catch(() => undefined), []);
    const reloadQueues = useCallback(() => api.getQueues().then(setQueues).catch(() => undefined), []);
    const reloadAll = useCallback(() => {
        void downloads.refresh();
        void refreshStats();
    }, [downloads.refresh, refreshStats]);
    const receiveDroppedLinks = useCallback((links: string[]) => {
        setDroppedText(links.join("\n"));
        setAddQueueId("");
        setDialog("add");
    }, []);
    const dragging = useLinkDrop(receiveDroppedLinks);

    useEffect(() => {
        Promise.all([api.getSettings(), api.getQueues(), api.getStats()])
            .then(([appSettings, queueList, appStats]) => {
                setSettings(appSettings);
                setQueues(queueList);
                setStats(appStats);
                setSearchText(downloads.filters.search || "");
                if (downloads.filters.pageSize !== appSettings.pageSize) {
                    downloads.setFilters((value) => ({...value, page: 1, pageSize: appSettings.pageSize}));
                }
            })
            .catch((error) => notify(error instanceof Error ? error.message : String(error), "error"));
    }, []);

    useEffect(() => {
        document.title = route.page === "settings" ? "Settings · Fletch" : route.page === "about" ? "About · Fletch" : "Fletch Downloader v3";
    }, [route.page]);

    useEffect(() => {
        if (!settings) return;
        document.documentElement.style.setProperty("--font-scale", String(settings.uiScale / 100));
        document.documentElement.dataset.reduceMotion = settings.reduceMotion ? "true" : "false";
        document.documentElement.dataset.fullUrls = settings.showFullUrls ? "true" : "false";
    }, [settings]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            downloads.setFilters((value) => value.search === searchText ? value : {
                ...value,
                search: searchText,
                page: 1
            });
        }, 280);
        return () => window.clearTimeout(timer);
    }, [searchText]);

    useEffect(() => {
        const shortcuts = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement;
            const typing = target.matches("input,textarea,select") || target.isContentEditable;
            if (typing) return;
            if (event.key === "?" || event.key === "F1") {
                event.preventDefault();
                navigate("/about/shortcuts");
            } else if (event.key === "/") {
                event.preventDefault();
                (document.querySelector(".search input") as HTMLInputElement | null)?.focus();
            } else if (event.key.toLowerCase() === "n" && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                setDroppedText("");
                const selected = queues.find((queue) => queue.id === downloads.filters.queueId);
                setAddQueueId(selected?.builtIn || selected?.runtimeState === "ARCHIVED" ? "" : selected?.id || "");
                setDialog("add");
            }
        };
        window.addEventListener("keydown", shortcuts);
        return () => window.removeEventListener("keydown", shortcuts);
    }, [queues, downloads.filters.queueId, navigate]);

    const eventHandlers = useMemo(() => ({
        "download-progress": downloads.patchProgress,
        "download-state": (payload: any) => {
            downloads.patchStatus(payload.id, payload.status);
            window.setTimeout(() => {
                reloadAll();
                void reloadQueues();
            }, 120);
        },
        "download-created": reloadAll,
        "download-deleted": reloadAll,
        "list-cleared": reloadAll,
        "stats-changed": refreshStats,
        "queue-changed": (payload: any) => setStats((current) => current ? {...current, ...payload} : current),
        "queue-state": () => {
            void reloadQueues();
            reloadAll();
        },
        "queue-schedule-changed": () => {
            void reloadQueues();
            reloadAll();
        },
    }), [downloads.patchProgress, downloads.patchStatus, reloadAll, reloadQueues, refreshStats]);
    const connected = useEventStream(eventHandlers);

    const setFilter = (patch: any) => downloads.setFilters((value) => ({...value, ...patch, page: 1}));
    const handleQueuesChanged = (next: DownloadQueue[]) => {
        setQueues(next);
        if (downloads.filters.queueId && !next.some((queue) => queue.id === downloads.filters.queueId)) setFilter({queueId: undefined});
    };
    const openQueueSettings = (queue: DownloadQueue) => {
        setQueueTarget(queue);
        setDialog("queues");
    };
    const openQueues = () => {
        setQueueTarget(null);
        setDialog("queues");
    };
    const closeDialog = () => {
        setDialog(null);
        setQueueTarget(null);
    };
    const selectedQueue = queues.find((queue) => queue.id === downloads.filters.queueId);
    const refreshQueueState = () => {
        void reloadQueues();
        reloadAll();
    };

    const openAdd = () => {
        setDroppedText("");
        const selected = queues.find((queue) => queue.id === downloads.filters.queueId);
        setAddQueueId(selected?.builtIn || selected?.runtimeState === "ARCHIVED" ? "" : selected?.id || "");
        setDialog("add");
    };
    const saveSettings = (next: AppSettings) => {
        setSettings(next);
        downloads.setFilters((value) => ({...value, page: 1, pageSize: next.pageSize}));
        void reloadQueues();
        notify("Settings applied immediately.");
    };

    return <div className="app-shell">
        <AppHeader connected={connected} mode={appearance.mode}
                   queue={route.page === "downloads" && selectedQueue?.runtimeState !== "ARCHIVED" ? selectedQueue : undefined}
                   onQuickAdded={(message) => {
                       notify(message);
                       reloadAll();
                       void reloadQueues()
                   }} onError={(message) => notify(message, "error")}
                   onToggleMode={appearance.toggleMode} onThemes={() => setDialog("themes")} onAdd={openAdd}
                   onSettings={() => navigate("/settings/general")} onQueues={openQueues}
                   onApi={() => navigate("/about/api-docs")}
                   onAbout={() => navigate("/about/about")} onShortcuts={() => navigate("/about/shortcuts")}
                   onHome={() => navigate("/")} onMobileMenu={() => setMobileNavOpen(true)}/>

        {route.page === "downloads" && <div className="dashboard-area">
            <QueueSidebar queues={queues} selected={downloads.filters.queueId}
                          onSelect={(queueId) => setFilter({queueId})}
                          onQueueSettings={openQueueSettings} onNewQueue={openQueues}
                          onMainSettings={() => navigate("/settings/float-queue")}
                          onThemes={() => setDialog("themes")} onSettings={() => navigate("/settings/general")}
                          onApi={() => navigate("/about/api-docs")} onAbout={() => navigate("/about/about")}/>
            <main className="content">
                <div className="page-heading">
                    <div><span>Download workspace</span><h1>{selectedQueue?.name || "All downloads"}</h1>
                        <p>{selectedQueue ? `${selectedQueue.kind === "SESSION" ? "One-time Session Queue" : "Reusable Routine Queue"} · ${selectedQueue.scheduleEnabled ? "schedule enabled" : "no schedule"}` : "Monitor active transfers, inspect multipart progress, and manage your download history."}</p>
                    </div>
                    <div className="page-heading-actions">{selectedQueue &&
                        <QueueControls queue={selectedQueue} onChanged={refreshQueueState}
                                       onError={(message) => notify(message, "error")}/>}
                        <div className="page-status"><i
                            className={connected ? "online" : ""}/><span><b>{connected ? "Live updates" : "Connecting"}</b><small>Server-Sent
                            Events</small></span></div>
                    </div>
                </div>
                <StatsStrip stats={stats}/>
                <DownloadToolbar filters={{...downloads.filters, search: searchText}}
                                 onStatus={(status) => setFilter({status})} onSearch={setSearchText}
                                 onClear={() => setDialog("clear")}/>
                <DownloadTable items={downloads.data.items} loading={downloads.loading}
                               confirmFileDeletion={settings?.confirmFileDeletion} onChanged={reloadAll}
                               onError={(message) => notify(message, "error")}/>
                <Pagination page={downloads.data.page} pageCount={downloads.data.pageCount} total={downloads.data.total}
                            pageSize={downloads.data.pageSize}
                            onPage={(page) => downloads.setFilters((value) => ({...value, page}))}/>
            </main>
        </div>}
        {route.page === "settings" && settings &&
            <SettingsPage initial={settings} section={route.section} navigate={navigate} onSaved={saveSettings}
                          onError={(message) => notify(message, "error")} onThemes={() => setDialog("themes")}/>}
        {route.page === "about" && <AboutPage section={route.section} navigate={navigate}/>}

        <MobileNavigationDrawer open={mobileNavOpen} queues={queues} selected={downloads.filters.queueId}
                                status={downloads.filters.status} onClose={() => setMobileNavOpen(false)}
                                onQueue={(queueId) => {
                                    setFilter({queueId});
                                    navigate("/")
                                }} onStatus={(status) => {
            setFilter({status});
            navigate("/")
        }} onAdd={openAdd} onQueues={openQueues}
                                onThemes={() => setDialog("themes")} onSettings={() => navigate("/settings/general")}
                                onAbout={() => navigate("/about/about")} onApi={() => navigate("/about/api-docs")}/>
        {dragging && <LinkDropOverlay/>}
        {dialog === "add" && <AddDownloadsDialog queues={queues} initialText={droppedText} initialQueueId={addQueueId}
                                                 onClose={closeDialog} onCreated={(message) => {
            notify(message);
            reloadAll()
        }} onError={(message) => notify(message, "error")}/>}
        {dialog === "queues" && <QueuesDialog initial={queues} initiallySelected={queueTarget} onClose={closeDialog}
                                              onChanged={handleQueuesChanged} onOpenMainSettings={() => {
            closeDialog();
            navigate("/settings/float-queue")
        }} onError={(message) => notify(message, "error")}/>}
        {dialog === "clear" && <ClearListDialog onClose={closeDialog} onCleared={(count) => {
            notify(`${count} record${count === 1 ? "" : "s"} cleared; files and statistics preserved.`);
            reloadAll()
        }} onError={(message) => notify(message, "error")}/>}
        {dialog === "themes" &&
            <ThemeDialog selected={appearance.themeId} mode={appearance.mode} onSelect={appearance.setThemeId}
                         onMode={appearance.setMode} onClose={closeDialog}/>}
        {toast && <div className={`toast ${toast.kind}`}><span>{toast.kind === "success" ? <CheckCircle2/> :
            <AlertCircle/>}</span><b>{toast.message}</b>
            <button onClick={() => setToast(null)}><X/></button>
        </div>}
    </div>;
}
