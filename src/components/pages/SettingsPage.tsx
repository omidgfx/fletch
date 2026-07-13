import {CircleDot, Download, Gauge, MonitorCog, Save, Settings, SlidersHorizontal} from "lucide-react";
import {type FormEvent, useState} from "react";
import type {AppSettings} from "../../types/models";
import {api} from "../../lib/api";
import {SidebarFooter} from "../SidebarFooter";

const sections = [
    ["general", "General", Settings], ["downloads", "Downloads", Download], ["float-queue", "Float Queue", CircleDot],
    ["performance", "Performance", Gauge], ["interface", "Interface", MonitorCog], ["advanced", "Advanced", SlidersHorizontal],
] as const;

export function SettingsPage({initial, section, navigate, onSaved, onError, onThemes}: {
    initial: AppSettings;
    section: string;
    navigate: (path: string) => void;
    onSaved: (settings: AppSettings) => void;
    onError: (message: string) => void;
    onThemes: () => void;
}) {
    const [value, setValue] = useState(initial);
    const [busy, setBusy] = useState(false);
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        try {
            onSaved(await api.saveSettings(value))
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error))
        } finally {
            setBusy(false)
        }
    };
    const current = sections.some(([id]) => id === section) ? section : "general";
    return <div className="route-page settings-page">
        <aside className="route-sidebar">
            <div className="route-sidebar-title"><span>Fletch</span><h2>Settings</h2><p>Application and engine
                preferences</p></div>
            <nav>{sections.map(([id, label, Icon]) => <button key={id} className={current === id ? "active" : ""}
                                                              onClick={() => navigate(`/settings/${id}`)}>
                <Icon/><span>{label}</span></button>)}</nav>
            <SidebarFooter onHome={() => navigate("/")}/></aside>
        <form className="route-content" onSubmit={submit}><select className="route-mobile-select" value={current}
                                                                  onChange={event => navigate(`/settings/${event.target.value}`)}>{sections.map(([id, label]) =>
            <option key={id} value={id}>{label}</option>)}</select>
            <header className="route-heading">
                <div><span>Application settings</span><h1>{sections.find(([id]) => id === current)?.[1]}</h1><p>Changes
                    are stored in SQLite and applied to the running service immediately.</p></div>
                <button className="button primary" disabled={busy}><Save/>{busy ? "Saving…" : "Save changes"}</button>
            </header>
            {current === "general" && <div className="settings-page-section"><h2>General application behavior</h2><p
                className="section-lead">Control the server-wide storage location and total concurrency budget.</p>
                <div className="settings-card form-grid"><label className="field span-2"><span>Download root
                    directory</span><input value={value.downloadDirectory} onChange={e => setValue({
                    ...value,
                    downloadDirectory: e.target.value
                })}/><small>New records use this location. Existing records retain their original absolute storage
                    root.</small></label><label className="field"><span>Global active download limit</span><input
                    type="number" min="1" max="64" value={value.globalMaxConcurrent}
                    onChange={e => setValue({...value, globalMaxConcurrent: Number(e.target.value)})}/><small>Hard limit
                    across every queue.</small></label><label className="field"><span>Downloads per page</span><input
                    type="number" min="10" max="100" value={value.pageSize}
                    onChange={e => setValue({...value, pageSize: Number(e.target.value)})}/><small>Pagination keeps
                    large histories responsive.</small></label></div>
            </div>}
            {current === "downloads" && <div className="settings-page-section"><h2>Network and download engine</h2><p
                className="section-lead">Timeouts and request identity used by every new transfer.</p>
                <div className="settings-card form-grid"><label className="field"><span>Connection/probe
                    timeout</span><input type="number" min="1" max="120" value={value.connectionTimeoutMs / 1000}
                                         onChange={e => setValue({
                                             ...value,
                                             connectionTimeoutMs: Number(e.target.value) * 1000
                                         })}/><small>Seconds allowed for HEAD and range-probe responses.</small></label><label
                    className="field"><span>Stream stall timeout</span><input type="number" min="5" max="600"
                                                                              value={value.stallTimeoutMs / 1000}
                                                                              onChange={e => setValue({
                                                                                  ...value,
                                                                                  stallTimeoutMs: Number(e.target.value) * 1000
                                                                              })}/><small>Abort a connection when no
                    bytes arrive for this many seconds.</small></label><label className="field span-2"><span>HTTP
                    User-Agent</span><input value={value.userAgent}
                                            onChange={e => setValue({...value, userAgent: e.target.value})}/><small>Sent
                    with resource probes and download requests.</small></label><label className="field"><span>Maximum
                    batch links</span><input type="number" min="1" max="10000" value={value.maxBatchSize}
                                             onChange={e => setValue({
                                                 ...value,
                                                 maxBatchSize: Number(e.target.value)
                                             })}/><small>Applies to the UI, API, and extension
                    submissions.</small></label></div>
            </div>}
            {current === "float-queue" &&
                <div className="settings-page-section"><h2>Built-in Float Queue</h2><p className="section-lead">Fallback
                    settings used whenever no explicit queue is selected.</p>
                    <div className="settings-card form-grid"><label className="field"><span>Active files</span><input
                        type="number" min="1" max="32" value={value.floatMaxConcurrent}
                        onChange={e => setValue({...value, floatMaxConcurrent: Number(e.target.value)})}/></label><label
                        className="field"><span>Connections per file</span><input type="number" min="1" max="16"
                                                                                  value={value.floatDefaultChunkCount}
                                                                                  onChange={e => setValue({
                                                                                      ...value,
                                                                                      floatDefaultChunkCount: Number(e.target.value)
                                                                                  })}/></label><label
                        className="field span-2"><span>Default relative folder</span><input
                        value={value.floatDefaultDirectory}
                        onChange={e => setValue({...value, floatDefaultDirectory: e.target.value})}
                        placeholder="Download root"/></label><label className="field span-2"><span>Pause behavior</span><select
                        value={value.floatPauseBehavior}
                        onChange={e => setValue({...value, floatPauseBehavior: e.target.value as any})}>
                        <option value="HOLD">Hold the slot</option>
                        <option value="RELEASE">Release the slot</option>
                    </select><small>HOLD prevents another file from taking a deliberately paused file’s
                        position.</small></label></div>
                </div>}
            {current === "performance" &&
                <div className="settings-page-section"><h2>Persistence and write frequency</h2><p
                    className="section-lead">Tune SQLite progress checkpoints. Larger intervals reduce writes but retain
                    slightly less progress after a hard crash.</p>
                    <div className="settings-card form-grid"><label className="field"><span>Progress checkpoint
                        size</span><input type="number" min="64" max="16384"
                                          value={Math.round(value.progressPersistBytes / 1024)}
                                          onChange={e => setValue({
                                              ...value,
                                              progressPersistBytes: Number(e.target.value) * 1024
                                          })}/><small>KiB received before writing chunk progress.</small></label><label
                        className="field"><span>Progress checkpoint interval</span><input type="number" min="250"
                                                                                          max="30000" step="250"
                                                                                          value={value.progressPersistIntervalMs}
                                                                                          onChange={e => setValue({
                                                                                              ...value,
                                                                                              progressPersistIntervalMs: Number(e.target.value)
                                                                                          })}/><small>Maximum
                        milliseconds between progress writes.</small></label>
                        <div className="settings-advice span-2"><b>Recommended defaults</b><p>256 KiB and 1000 ms
                            provide responsive resume behavior with low SQLite write pressure, including on
                            Android/Termux.</p></div>
                    </div>
                </div>}
            {current === "interface" && <div className="settings-page-section"><h2>Interface and accessibility</h2><p
                className="section-lead">Increase readability, reduce animation, or expose complete source URLs.</p>
                <div className="settings-card form-grid"><label className="field"><span>Text size</span><input
                    type="range" min="85" max="130" step="5" value={value.uiScale}
                    onChange={e => setValue({...value, uiScale: Number(e.target.value)})}/><small>{value.uiScale}% —
                    changes typography only; buttons, dialogs, and layout dimensions remain unchanged.</small></label>
                    <div className="field"><span>Application themes</span>
                        <button type="button" className="button quiet settings-theme-button" onClick={onThemes}>Open
                            14-theme gallery
                        </button>
                        <small>Each theme includes separate light and dark palettes.</small></div>
                    <label className="setting-check span-2"><input type="checkbox" checked={value.reduceMotion}
                                                                   onChange={e => setValue({
                                                                       ...value,
                                                                       reduceMotion: e.target.checked
                                                                   })}/><span><b>Reduce interface motion</b><small>Disables
                        modal, progress, and transition animations where possible.</small></span></label><label
                        className="setting-check span-2"><input type="checkbox" checked={value.showFullUrls}
                                                                onChange={e => setValue({
                                                                    ...value,
                                                                    showFullUrls: e.target.checked
                                                                })}/><span><b>Show full source URLs</b><small>Allows URL
                        text to wrap instead of truncating in download rows.</small></span></label></div>
            </div>}
            {current === "advanced" && <div className="settings-page-section"><h2>Safety and advanced behavior</h2><p
                className="section-lead">Options that affect destructive actions and API usage.</p>
                <div className="settings-card form-grid"><label className="setting-check span-2"><input type="checkbox"
                                                                                                        checked={value.confirmFileDeletion}
                                                                                                        onChange={e => setValue({
                                                                                                            ...value,
                                                                                                            confirmFileDeletion: e.target.checked
                                                                                                        })}/><span><b>Confirm
                    before deleting files</b><small>Recommended. Record-only removal always remains explicit and
                    preserves downloaded data.</small></span></label>
                    <div className="settings-warning span-2"><b>Public exposure warning</b><p>Fletch intentionally
                        downloads arbitrary submitted URLs. Do not expose it publicly without authentication, TLS,
                        firewall rules, and a restricted CORS origin.</p></div>
                </div>
            </div>}
        </form>
    </div>;
}
