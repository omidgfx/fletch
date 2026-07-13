import {Clock3, Github, Home} from "lucide-react";
import {useEffect, useState} from "react";
import {api} from "../lib/api";

export function SidebarFooter({onHome, compact = false}: { onHome?: () => void; compact?: boolean }) {
    const [clock, setClock] = useState<{ offset: number; timezone: string } | null>(null);
    const [, tick] = useState(0);
    useEffect(() => {
        let mounted = true;
        const sync = () => api.getServerTime().then(value => {
            if (mounted) setClock({offset: value.timestamp - Date.now(), timezone: value.timezone})
        }).catch(() => undefined);
        void sync();
        const syncTimer = window.setInterval(sync, 30_000);
        const tickTimer = window.setInterval(() => tick(value => value + 1), 1_000);
        return () => {
            mounted = false;
            clearInterval(syncTimer);
            clearInterval(tickTimer)
        }
    }, []);
    const now = new Date(Date.now() + (clock?.offset || 0));
    const date = clock ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
        timeZone: clock.timezone
    }).format(now) : "در حال دریافت زمان…";
    const time = clock ? new Intl.DateTimeFormat("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: clock.timezone
    }).format(now) : "--:--:--";
    return <footer className={`shared-sidebar-footer ${compact ? "compact" : ""}`}>{onHome &&
        <button onClick={onHome}><Home/><span>Back to downloads</span></button>}
        <div className="server-clock">
            <Clock3/>
            <span>
                <b>{time}</b>
                <small dir={'ltr'}>{date}</small>
                <em>{clock?.timezone || "Server time"}</em>
            </span>
        </div>
        <div className="footer-author"><a href="https://github.com/omidgfx" target="_blank" rel="noreferrer"><Github/>Pejman
            Chatrrouz</a><span>Fletch v3.3.1</span></div>
    </footer>
}
