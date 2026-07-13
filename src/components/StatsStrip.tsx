import {Activity, ArrowDownToLine, CheckCircle2, Layers3} from "lucide-react";
import type {LifetimeStats} from "../types/models";
import {formatBytes} from "../lib/format";

export function StatsStrip({stats}: { stats: LifetimeStats | null }) {
    const completion = stats?.lifetimeCreated ? Math.round((stats.lifetimeCompleted / stats.lifetimeCreated) * 100) : 0;
    return <section className="stats-strip">
        <article className="stat-card primary">
            <div className="stat-top"><span><Activity/></span><em>Live activity</em></div>
            <div className="stat-value"><strong>{stats?.activeThreads ?? 0}</strong><small>active downloads</small>
            </div>
            <footer>{stats?.queuedCount ?? 0} waiting across queues</footer>
        </article>
        <article className="stat-card coral">
            <div className="stat-top"><span><Layers3/></span><em>Reserved capacity</em></div>
            <div className="stat-value"><strong>{stats?.floatingCount ?? 0}</strong><small>held slots</small></div>
            <footer>Paused with HOLD behavior</footer>
        </article>
        <article className="stat-card success">
            <div className="stat-top"><span><CheckCircle2/></span><em>Completion history</em></div>
            <div className="stat-value"><strong>{stats?.lifetimeCompleted ?? 0}</strong><small>finished files</small>
            </div>
            <footer><span className="mini-meter"><i style={{width: `${completion}%`}}/></span>{completion}% completion
            </footer>
        </article>
        <article className="stat-card amber">
            <div className="stat-top"><span><ArrowDownToLine/></span><em>Total network data</em></div>
            <div className="stat-value text-value">
                <strong>{formatBytes(stats?.lifetimeReceivedBytes ?? 0)}</strong><small>received by Fletch</small></div>
            <footer>{stats?.lifetimeCreated ?? 0} download records created</footer>
        </article>
    </section>;
}
