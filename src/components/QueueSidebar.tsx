import {
    Braces,
    CircleDot,
    Gauge,
    Info,
    Network,
    Palette,
    Plus,
    Repeat2,
    Settings,
    Settings2,
    TimerReset
} from "lucide-react";
import type {DownloadQueue} from "../types/models";
import {SidebarFooter} from "./SidebarFooter";

function QueueIcon({queue}: { queue: DownloadQueue }) {
    if (queue.builtIn) return <CircleDot/>;
    return queue.kind === "SESSION" ? <TimerReset/> : <Repeat2/>;
}

function QueueGroup({title, queues, selected, onSelect, onSettings}: {
    title: string;
    queues: DownloadQueue[];
    selected?: string;
    onSelect: (id: string) => void;
    onSettings: (queue: DownloadQueue) => void;
}) {
    if (!queues.length) return null;
    return <div className="queue-group">
        <div className="queue-group-title">{title}<span>{queues.length}</span></div>
        {queues.map((queue) => <div className={`queue-nav ${selected === queue.id ? "active" : ""}`} key={queue.id}>
            <button className="queue-select" onClick={() => onSelect(queue.id)}>
                <span className={`queue-mark ${queue.enabled ? "enabled" : ""}`}><QueueIcon queue={queue}/></span>
                <span><b>{queue.name}</b><small>{queue.builtIn ? "Automatic fallback" : queue.runtimeState === "STALE" ? "Missed schedule window" : queue.runtimeState === "ARCHIVED" ? "Archived session" : queue.runtimeState === "RUNNING" ? `${queue.activeCount || 0} active · ${queue.pendingCount || 0} pending` : queue.kind === "SESSION" ? "One-time session" : queue.scheduleEnabled ? `${queue.scheduleStart}–${queue.scheduleEnd}` : `${queue.maxConcurrent} active · ${queue.defaultChunkCount} parts`}</small></span>
            </button>
            <button className="queue-settings"
                    title={queue.builtIn ? "Open Float Queue settings" : `Configure ${queue.name}`}
                    onClick={() => onSettings(queue)}><Settings2/></button>
        </div>)}</div>;
}

export function QueueSidebar({
                                 queues,
                                 selected,
                                 onSelect,
                                 onQueueSettings,
                                 onNewQueue,
                                 onMainSettings,
                                 onThemes,
                                 onSettings,
                                 onAbout,
                                 onApi
                             }: {
    queues: DownloadQueue[]; selected?: string; onSelect: (id?: string) => void;
    onQueueSettings: (queue: DownloadQueue) => void; onNewQueue: () => void; onMainSettings: () => void;
    onThemes: () => void; onSettings: () => void; onAbout: () => void; onApi: () => void;
}) {
    const visible = queues.filter((queue) => queue.runtimeState !== "ARCHIVED");
    const active = visible.filter((queue) => queue.runtimeState === "RUNNING");
    const attention = visible.filter((queue) => ["STALE", "PAUSED", "STOPPED"].includes(queue.runtimeState));
    const regular = visible.filter((queue) => !active.includes(queue) && !attention.includes(queue));
    const archived = queues.filter((queue) => queue.runtimeState === "ARCHIVED");
    const configure = (queue: DownloadQueue) => queue.builtIn ? onMainSettings() : onQueueSettings(queue);
    return <aside className="queue-sidebar">
        <div className="sidebar-section">
            <div className="side-title"><span>Workspace</span></div>
            <button className={`side-item ${!selected ? "active" : ""}`} onClick={() => onSelect(undefined)}>
                <Gauge/><span><b>All downloads</b><small>Every queue and state</small></span></button>
        </div>
        <div className="sidebar-section queue-section">
            <div className="side-title"><span>Queues</span>
                <button title="Create queue" onClick={onNewQueue}><Plus/></button>
            </div>
            <div className="queue-list">
                <QueueGroup title="Running now" queues={active} selected={selected} onSelect={onSelect}
                            onSettings={configure}/>
                <QueueGroup title="Needs action" queues={attention} selected={selected} onSelect={onSelect}
                            onSettings={configure}/>
                <QueueGroup title="Ready" queues={regular} selected={selected} onSelect={onSelect}
                            onSettings={configure}/>
                <QueueGroup title="Session archive" queues={archived} selected={selected} onSelect={onSelect}
                            onSettings={configure}/>
            </div>
        </div>
        <div className="sidebar-section sidebar-tools">
            <div className="side-title"><span>Tools</span></div>
            <button className="side-item" onClick={onNewQueue}><Network/><span><b>Manage queues</b><small>Create,
                schedule, and archive</small></span></button>
            <button className="side-item" onClick={onThemes}><Palette/><span><b>Themes</b><small>Fourteen light and dark
                palettes</small></span></button>
            <button className="side-item" onClick={onSettings}><Settings/><span><b>Settings</b><small>Engine and
                interface options</small></span></button>
            <button className="side-item" onClick={onApi}><Braces/><span><b>API documentation</b><small>Endpoints and
                integration</small></span></button>
            <button className="side-item" onClick={onAbout}><Info/><span><b>About Fletch</b><small>Project, shortcuts,
                and license</small></span></button>
        </div>
        <SidebarFooter/>
    </aside>;
}
