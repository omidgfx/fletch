import {useState} from "react";
import {ShieldCheck} from "lucide-react";
import {api} from "../../lib/api";
import {Modal} from "../Modal";

export function ClearListDialog({onClose, onCleared, onError}: {
    onClose: () => void; onCleared: (count: number) => void; onError: (message: string) => void;
}) {
    const [scope, setScope] = useState<"completed" | "terminal" | "all">("completed");
    const [busy, setBusy] = useState(false);
    const clear = async () => {
        setBusy(true);
        try {
            const result: any = await api.clearList(scope, false);
            onCleared(result.removed || 0);
            onClose();
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    };
    return <Modal title="Clear download list" subtitle="Remove database records without deleting downloaded files."
                  onClose={onClose}>
        <div className="modal-body form-stack">
            <label className="field"><span>Records to clear</span><select value={scope}
                                                                          onChange={(event) => setScope(event.target.value as any)}>
                <option value="completed">Completed only</option>
                <option value="terminal">Completed, errors, paused, and parked</option>
                <option value="all">Everything (also stops active downloads)</option>
            </select></label>
            <div className="notice safe"><ShieldCheck/>
                <div><b>Files are preserved</b><span>Finished files and partial .part files remain on disk. Lifetime
                    byte and completion statistics are also preserved.</span></div>
            </div>
            <footer className="modal-actions">
                <button className="button ghost" onClick={onClose}>Cancel</button>
                <button disabled={busy} className="button danger-button"
                        onClick={() => void clear()}>{busy ? "Clearing…" : "Clear records only"}</button>
            </footer>
        </div>
    </Modal>;
}
