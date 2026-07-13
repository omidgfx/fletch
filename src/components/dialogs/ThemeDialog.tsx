import {Check, Moon, Sun} from "lucide-react";
import {type ThemeMode, THEMES} from "../../lib/themes";
import {Modal} from "../Modal";

export function ThemeDialog({selected, mode, onSelect, onMode, onClose}: {
    selected: string;
    mode: ThemeMode;
    onSelect: (id: string) => void;
    onMode: (mode: ThemeMode) => void;
    onClose: () => void;
}) {
    return <Modal title="Appearance"
                  subtitle="Choose a complete palette and switch independently between light and dark mode."
                  onClose={onClose} wide>
        <div className="modal-body theme-dialog">
            <div className="mode-switch" role="group" aria-label="Color mode">
                <button className={mode === "light" ? "active" : ""} onClick={() => onMode("light")}><Sun/>Light
                </button>
                <button className={mode === "dark" ? "active" : ""} onClick={() => onMode("dark")}><Moon/>Dark</button>
            </div>
            <div className="theme-grid">{THEMES.map((theme) => {
                const palette = theme[mode];
                return <button key={theme.id} className={`theme-card ${selected === theme.id ? "selected" : ""}`}
                               onClick={() => onSelect(theme.id)}
                               style={{
                                   "--preview-bg": palette.background,
                                   "--preview-surface": palette.surface,
                                   "--preview-sidebar": palette.sidebar,
                                   "--preview-border": palette.border,
                                   "--preview-primary": palette.primary,
                                   "--preview-accent": palette.accent,
                                   "--preview-heading": palette.heading
                               } as any}>
                    <span className="theme-preview"><i/><i/><i/><i/><i/></span>
                    <span className="theme-card-copy"><b>{theme.name}</b><small>{theme.description}</small><em><i
                        style={{background: palette.primary}}/><i style={{background: palette.accent}}/><i
                        style={{background: palette.success}}/></em></span>
                    {selected === theme.id && <span className="theme-check"><Check/></span>}
                </button>;
            })}</div>
            <footer className="modal-actions"><span className="modal-hint">Theme preferences are stored in this
                browser.</span>
                <button className="button primary" onClick={onClose}>Done</button>
            </footer>
        </div>
    </Modal>;
}
