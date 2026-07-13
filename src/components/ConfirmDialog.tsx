import {AlertTriangle, FileCheck2, Trash2} from "lucide-react";
import {Modal} from "./Modal";

export interface ConfirmRequest {
    title: string;
    message: string;
    detail?: string;
    confirmLabel: string;
    tone?: "danger" | "warning";
    preservesFile?: boolean;
}

export function ConfirmDialog({request, onCancel, onConfirm, busy = false}: {
    request: ConfirmRequest; onCancel: () => void; onConfirm: () => void; busy?: boolean;
}) {
    const danger = request.tone === "danger";
    return <Modal title={request.title} subtitle="Please review this action before continuing." onClose={onCancel}>
        <div className="modal-body confirm-dialog">
            <div className={`confirm-symbol ${danger ? "danger" : "warning"}`}>{danger ? <Trash2/> :
                <AlertTriangle/>}</div>
            <div className="confirm-copy"><h3>{request.message}</h3>{request.detail && <p>{request.detail}</p>}</div>
            {request.preservesFile &&
                <div className="preserve-note"><FileCheck2/><span><b>Your downloaded file stays on disk.</b> Only the
                    Fletch list entry is removed.</span></div>}
            <footer className="modal-actions">
                <button className="button quiet" onClick={onCancel}>Cancel</button>
                <button disabled={busy} className={`button ${danger ? "danger-button" : "primary"}`}
                        onClick={onConfirm}>{busy ? "Working…" : request.confirmLabel}</button>
            </footer>
        </div>
    </Modal>;
}
