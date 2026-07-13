const DEFAULTS = {baseUrl: "http://localhost:3000", defaultQueueId: "", contextAction: "start"};
const $ = (id) => document.getElementById(id);
const cleanBase = (value) => String(value || DEFAULTS.baseUrl).trim().replace(/\/+$/, "");

function links() {
    return $("links").value.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
}

function updateCount() {
    const count = links().length;
    $("count").textContent = `${count} link${count === 1 ? "" : "s"}`;
}

function show(message, kind = "info") {
    const node = $("status");
    node.hidden = false;
    node.className = `ext-status ${kind}`;
    node.textContent = message;
}

async function loadQueues() {
    const settings = await browser.storage.local.get(DEFAULTS);
    $("server").textContent = cleanBase(settings.baseUrl);
    try {
        const response = await fetch(`${cleanBase(settings.baseUrl)}/api/queues`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const queues = await response.json();
        const select = $("queue");
        select.innerHTML = '<option value="">Automatic — Float Queue</option>';
        for (const queue of queues.filter((item) => !item.builtIn && item.enabled && item.runtimeState !== "ARCHIVED")) {
            const option = document.createElement("option");
            option.value = queue.id;
            option.textContent = queue.name + (queue.scheduleEnabled ? ` · ${queue.scheduleStart}–${queue.scheduleEnd}` : "");
            select.appendChild(option);
        }
        select.value = settings.defaultQueueId || "";
        show("Connected to Fletch.", "success");
    } catch (error) {
        show(`Cannot reach Fletch: ${error.message}`, "error");
    }
}

$("links").addEventListener("input", updateCount);
$("open-options").addEventListener("click", () => browser.runtime.openOptionsPage());
$("refresh").addEventListener("click", loadQueues);
$("send").addEventListener("click", async () => {
    const urls = links();
    if (!urls.length) {
        show("Paste at least one link.", "error");
        return
    }
    const button = $("send");
    button.disabled = true;
    button.textContent = "Sending…";
    try {
        const settings = await browser.storage.local.get(DEFAULTS);
        const payload = {urls, action: $("action").value};
        if ($("queue").value) payload.queueId = $("queue").value;
        const response = await fetch(`${cleanBase(settings.baseUrl)}/api/v3/downloads`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok && response.status !== 207) throw new Error(body.error || `HTTP ${response.status}`);
        const count = body.created?.length || 0, failed = body.errors?.length || 0;
        show(`${count} added${failed ? `; ${failed} invalid` : ""}.`, failed ? "info" : "success");
        if (count) $("links").value = "";
        updateCount();
    } catch (error) {
        show(error.message || String(error), "error")
    } finally {
        button.disabled = false;
        button.textContent = "Send links to Fletch"
    }
});
loadQueues();
updateCount();
