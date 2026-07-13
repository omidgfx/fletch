import {ListX, Search} from "lucide-react";
import type {DownloadFilters} from "../types/api";

const tabs: Array<[string, DownloadFilters["status"]]> = [
    ["All", "ALL"], ["In progress", "ACTIVE"], ["Downloading now", "DOWNLOADING"],
    ["Completed", "COMPLETED"], ["Needs attention", "ERROR"],
];

export function DownloadToolbar({filters, onStatus, onSearch, onClear}: {
    filters: DownloadFilters; onStatus: (status: DownloadFilters["status"]) => void;
    onSearch: (value: string) => void; onClear: () => void;
}) {
    return <div className="toolbar">
        <nav className="tabs">{tabs.map(([label, status]) => <button key={label}
                                                                     className={filters.status === status ? "active" : ""}
                                                                     onClick={() => onStatus(status)}>{label}</button>)}</nav>
        <div className="toolbar-right">
            <label className="search"><Search size={14}/><input value={filters.search || ""}
                                                                onChange={(event) => onSearch(event.target.value)}
                                                                placeholder="Filter filename or URL"/></label>
            <button className="button ghost danger-soft" onClick={onClear}><ListX size={14}/> Clear list</button>
        </div>
    </div>;
}
