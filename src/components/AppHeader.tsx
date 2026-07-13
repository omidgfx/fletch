import {Menu, Moon, Plus, Sun} from "lucide-react";
import type {ThemeMode} from "../lib/themes";
import type {DownloadQueue} from "../types/models";
import {QuickDownload} from "./QuickDownload";

export function AppHeader({connected, mode, queue, onQuickAdded, onError, onToggleMode, onAdd, onHome, onMobileMenu}: {
    connected: boolean;
    mode: ThemeMode;
    queue?: DownloadQueue;
    onQuickAdded: (message: string) => void;
    onError: (message: string) => void;
    onToggleMode: () => void;
    onThemes: () => void;
    onAdd: () => void;
    onSettings: () => void;
    onQueues: () => void;
    onApi: () => void;
    onAbout: () => void;
    onShortcuts: () => void;
    onHome: () => void;
    onMobileMenu: () => void;
}) {
    return <header className="app-header">
        <div className="header-brand-group">
            <button className="mobile-menu-button" onClick={onMobileMenu} aria-label="Open navigation"><Menu/></button>
            <button className="brand" onClick={onHome} title="Download workspace"><img src="/fletch-icon.svg" alt=""
                                                                                       className="brand-icon"/><span
                className="brand-copy"><b>Fletch</b><span>Download workspace</span></span><i>V3</i></button>
        </div>
        <div className="header-actions">
            <span className={`connection ${connected ? "online" : ""}`}><i/>{connected ? "Connected" : "Reconnecting"}
            </span>
            <QuickDownload queue={queue} onAdded={onQuickAdded} onError={onError}/>
            <button className="icon-button header-icon" onClick={onToggleMode}
                    title={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}>{mode === "dark" ? <Sun/> :
                <Moon/>}</button>
            <button className="button primary add-download-button" onClick={onAdd}><Plus/> <span>Add downloads</span>
            </button>
        </div>
    </header>;
}
