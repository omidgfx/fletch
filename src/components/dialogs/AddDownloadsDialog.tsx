import {type FormEvent, useMemo, useState} from "react";
import {CircleDot, FolderDown, Play, Rows3} from "lucide-react";
import type {AddAction} from "../../types/api";
import type {DownloadQueue} from "../../types/models";
import {api} from "../../lib/api";
import {Modal} from "../Modal";

export function AddDownloadsDialog({queues, initialText = "", initialQueueId = "", onClose, onCreated, onError}: {
    queues: DownloadQueue[];
    initialText?: string;
    initialQueueId?: string;
    onClose: () => void;
    onCreated: (message: string) => void;
    onError: (message: string) => void;
}) {
    const [text, setText] = useState(initialText);
    const [queueId, setQueueId] = useState(initialQueueId);
    const selected = useMemo(() => queues.find((queue) => queue.id === (queueId || "float")), [queues, queueId]);
    const [action, setAction] = useState<AddAction>("start");
    const [directory, setDirectory] = useState("");
    const [chunks, setChunks] = useState(selected?.defaultChunkCount || 4);
    const [busy, setBusy] = useState(false);
    const lineCount = text.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith("#")).length;

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        try {
            const result = await api.createDownloads({
                text,
                queueId: queueId || undefined,
                action,
                directory: directory || undefined,
                chunkCount: chunks
            });
            const created = result.created?.length || 0;
            const failed = result.errors?.length || 0;
            onCreated(`${created} download${created === 1 ? "" : "s"} added${failed ? `; ${failed} invalid link${failed === 1 ? "" : "s"}` : ""}.`);
            onClose();
        } catch (error) {
            onError(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    };

    return <Modal title="Add downloads"
                  subtitle="Paste one URL per line. Choose a queue, or leave it automatic to use Float Queue."
                  onClose={onClose} wide>
        <form className="modal-body add-form" onSubmit={submit}>
            <label className="field span-2"><span>Download links <em>{lineCount} valid-looking
                line{lineCount === 1 ? "" : "s"}</em></span>
                <textarea autoFocus required rows={9} value={text} onChange={(event) => setText(event.target.value)}
                          placeholder={"https://example.com/archive.zip\nhttps://example.com/video.mp4"}/><small>You can
                    also drag links from any browser or document and drop them anywhere on Fletch.</small>
            </label>
            <section className="add-options span-2">
                <div className="section-heading"><FolderDown/>
                    <div><h4>Destination and connections</h4><p>These settings apply to every link in this batch.</p>
                    </div>
                </div>
                <div className="form-grid">
                    <label className="field"><span>Download queue</span><select value={queueId} onChange={(event) => {
                        const id = event.target.value;
                        setQueueId(id);
                        setChunks(queues.find((queue) => queue.id === (id || "float"))?.defaultChunkCount || 4);
                    }}>
                        <option value="">Automatic — Float Queue</option>
                        {queues.filter((queue) => !queue.builtIn && queue.enabled && queue.runtimeState !== "ARCHIVED").map((queue) =>
                            <option key={queue.id}
                                    value={queue.id}>{queue.name}{queue.scheduleEnabled ? " (scheduled)" : ""}</option>)}
                    </select><small>{selected?.builtIn ? "The built-in fallback configured in Application Settings." : selected?.scheduleEnabled ? `Runs during ${selected.scheduleStart}–${selected.scheduleEnd}.` : "Uses this queue’s limits and pause behavior."}</small></label>
                    <label className="field"><span>Connections per file</span><input type="number" min="1" max="16"
                                                                                     value={chunks}
                                                                                     onChange={(event) => setChunks(Number(event.target.value))}/><small>Servers
                        without range support automatically use one connection.</small></label>
                    <label className="field span-2"><span>Relative destination folder <em>optional
                        override</em></span><input value={directory}
                                                   onChange={(event) => setDirectory(event.target.value)}
                                                   placeholder={selected?.defaultDirectory || "Use the queue default folder"}/><small>Must
                        remain inside the configured download root.</small></label>
                </div>
            </section>
            <fieldset className="action-choice span-2">
                <legend>What should happen after adding?</legend>
                <label><input type="radio" checked={action === "start"}
                              onChange={() => setAction("start")}/><span><Play/><b>Enter the queue</b><small>Start when
                    the selected queue has capacity and its schedule is open.</small></span></label>
                <label><input type="radio" checked={action === "queue"}
                              onChange={() => setAction("queue")}/><span><Rows3/><b>Keep for later</b><small>Park the
                    downloads until you manually press Start.</small></span></label>
                <div className="queue-policy-note"><CircleDot/><span>Scheduling is configured on the queue itself—not
                    separately for each link.</span></div>
            </fieldset>
            <footer className="modal-actions span-2">
                <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
                <button disabled={busy || !lineCount}
                        className="button primary">{busy ? "Adding links…" : `Add ${lineCount || ""} download${lineCount === 1 ? "" : "s"}`}</button>
            </footer>
        </form>
    </Modal>;
}
