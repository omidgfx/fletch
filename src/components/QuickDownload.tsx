import {Download, Link2, LoaderCircle, X} from "lucide-react";
import {type FormEvent, useEffect, useRef, useState} from "react";
import type {DownloadQueue} from "../types/models";
import {api} from "../lib/api";

export function QuickDownload({queue, onAdded, onError}: {
    queue?: DownloadQueue;
    onAdded: (message: string) => void;
    onError: (message: string) => void
}) {
    const [value, setValue] = useState("");
    const [focused, setFocused] = useState(false);
    const [busy, setBusy] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const desktopInput = useRef<HTMLInputElement>(null);
    const mobileInput = useRef<HTMLInputElement>(null);
    const focusQuick = () => {
        if (window.matchMedia("(max-width: 600px)").matches) {
            setMobileOpen(true);
            requestAnimationFrame(() => mobileInput.current?.focus())
        } else desktopInput.current?.focus()
    };
    useEffect(() => {
        const shortcut = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                focusQuick()
            }
        };
        window.addEventListener("keydown", shortcut);
        return () => window.removeEventListener("keydown", shortcut)
    }, []);
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const urls = value.match(/https?:\/\/[^\s]+/gi) || [];
        if (!urls.length) {
            onError("Paste at least one complete HTTP or HTTPS link.");
            return
        }
        setBusy(true);
        try {
            const result = await api.createDownloads({urls, queueId: queue?.id, action: "start"});
            const count = result.created?.length || 0;
            onAdded(`${count} quick download${count === 1 ? "" : "s"} sent to ${queue?.name || "Float Queue"}.`);
            if (count) {
                setValue("");
                setMobileOpen(false)
            }
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error))
        } finally {
            setBusy(false)
        }
    };
    return <div className="quick-download-wrapper">
        <form className={`quick-download desktop-quick-download ${focused || value ? "open" : ""}`} onSubmit={submit}
              onClick={() => desktopInput.current?.focus()} title="Quick download (Ctrl/⌘ + K)"><Link2/><input
            ref={desktopInput} value={value} onChange={event => setValue(event.target.value)}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            placeholder={focused ? `Paste link · ${queue?.name || "Float Queue"}` : "Quick download"}/><span
            className="quick-queue">{queue?.name || "Float"}</span>
            <button disabled={busy || !value.trim()} title="Send to current queue">{busy ?
                <LoaderCircle className="spin"/> : <Download/>}</button>
        </form>
        <button className="mobile-quick-button" onClick={focusQuick} aria-label="Quick download"><Link2/></button>
        {mobileOpen &&
            <form className="mobile-quick-row" onSubmit={submit}><Link2/><input ref={mobileInput} value={value}
                                                                                onChange={event => setValue(event.target.value)}
                                                                                placeholder={`Paste a link · ${queue?.name || "Float Queue"}`}/>
                <button className="mobile-quick-submit" disabled={busy || !value.trim()}>{busy ?
                    <LoaderCircle className="spin"/> : <Download/>}</button>
                <button type="button" className="mobile-quick-close" onClick={() => setMobileOpen(false)}><X/></button>
            </form>}
    </div>
}
