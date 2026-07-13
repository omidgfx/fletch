import {
    Braces,
    CheckCircle2,
    CircleDot,
    Download,
    Gauge,
    Info,
    Palette,
    Plus,
    Settings,
    TriangleAlert,
    X
} from "lucide-react";
import type {DownloadFilters} from "../types/api";
import type {DownloadQueue} from "../types/models";
import {SidebarFooter} from "./SidebarFooter";

export function MobileNavigationDrawer({
                                           open,
                                           queues,
                                           selected,
                                           status,
                                           onClose,
                                           onQueue,
                                           onStatus,
                                           onAdd,
                                           onQueues,
                                           onThemes,
                                           onSettings,
                                           onAbout,
                                           onApi
                                       }: {
    open: boolean;
    queues: DownloadQueue[];
    selected?: string;
    status?: DownloadFilters["status"];
    onClose: () => void;
    onQueue: (id?: string) => void;
    onStatus: (status: DownloadFilters["status"]) => void;
    onAdd: () => void;
    onQueues: () => void;
    onThemes: () => void;
    onSettings: () => void;
    onAbout: () => void;
    onApi: () => void;
}) {
    if (!open) return null;
    const action = (fn: () => void) => () => {
        fn();
        onClose()
    };
    return <div className="mobile-drawer-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
        <aside className="mobile-drawer">
            <header>
                <div><img src="/fletch-icon.svg" alt=""/><span><b>Fletch</b><small>Navigation</small></span></div>
                <button onClick={onClose}><X/></button>
            </header>
            <div className="mobile-drawer-scroll">
                <section><h3>Workspace</h3>
                    <button className={!selected ? "active" : ""} onClick={action(() => onQueue(undefined))}>
                        <Gauge/><span>All downloads</span></button>
                    <button onClick={action(onAdd)}><Plus/><span>Add downloads</span></button>
                    <button onClick={action(onQueues)}><CircleDot/><span>Manage queues</span></button>
                </section>
                <section><h3>Download
                    views</h3>{[["ALL", "All states", Download], ["ACTIVE", "In progress", CircleDot], ["COMPLETED", "Completed", CheckCircle2], ["ERROR", "Needs attention", TriangleAlert]].map(([value, label, Icon]: any) =>
                    <button key={value} className={status === value ? "active" : ""}
                            onClick={action(() => onStatus(value))}><Icon/><span>{label}</span></button>)}</section>
                <section><h3>Queues</h3>{queues.filter(q => q.runtimeState !== "ARCHIVED").map(queue => <button
                    key={queue.id} className={selected === queue.id ? "active" : ""}
                    onClick={action(() => onQueue(queue.id))}><span
                    className={`drawer-queue-dot ${queue.runtimeState.toLowerCase()}`}/><span><b>{queue.name}</b><small>{queue.runtimeState.toLowerCase()} · {queue.pendingCount || 0} pending</small></span>
                </button>)}</section>
                <section><h3>Application</h3>
                    <button onClick={action(onThemes)}><Palette/><span>Themes</span></button>
                    <button onClick={action(onSettings)}><Settings/><span>Settings</span></button>
                    <button onClick={action(onApi)}><Braces/><span>API documentation</span></button>
                    <button onClick={action(onAbout)}><Info/><span>About Fletch</span></button>
                </section>
            </div>
            <SidebarFooter compact/></aside>
    </div>
}
