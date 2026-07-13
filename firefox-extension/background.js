const DEFAULTS = {baseUrl: "http://localhost:3000", defaultQueueId: "", contextAction: "start"};

function cleanBase(value) {
    return String(value || DEFAULTS.baseUrl).trim().replace(/\/+$/, "");
}

async function sendLinks(urls, actionOverride) {
    const settings = await browser.storage.local.get(DEFAULTS);
    const payload = {urls, action: actionOverride || settings.contextAction || "start"};
    if (settings.defaultQueueId) payload.queueId = settings.defaultQueueId;
    const response = await fetch(`${cleanBase(settings.baseUrl)}/api/v3/downloads`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok && response.status !== 207) throw new Error(body.error || `Fletch returned ${response.status}`);
    return body;
}

function createMenus() {
    browser.contextMenus.removeAll().then(() => {
        browser.contextMenus.create({id: "fletch-download", title: "Download link with Fletch", contexts: ["link"]});
        browser.contextMenus.create({id: "fletch-queue", title: "Queue link for later in Fletch", contexts: ["link"]});
    });
}

browser.runtime.onInstalled.addListener(async () => {
    const current = await browser.storage.local.get(DEFAULTS);
    await browser.storage.local.set(current);
    createMenus();
});
browser.runtime.onStartup.addListener(createMenus);

browser.contextMenus.onClicked.addListener(async (info) => {
    if (!info.linkUrl) return;
    try {
        const result = await sendLinks([info.linkUrl], info.menuItemId === "fletch-queue" ? "queue" : undefined);
        const count = result.created?.length || 0;
        await browser.notifications.create({
            type: "basic",
            iconUrl: browser.runtime.getURL("icons/fletch-icon.svg"),
            title: "Sent to Fletch",
            message: `${count} link${count === 1 ? "" : "s"} added successfully.`
        });
    } catch (error) {
        await browser.notifications.create({
            type: "basic",
            iconUrl: browser.runtime.getURL("icons/fletch-icon.svg"),
            title: "Fletch is unavailable",
            message: error.message || String(error)
        });
    }
});

browser.runtime.onMessage.addListener((message) => {
    if (message?.type === "fletch-send") return sendLinks(message.urls || [], message.action);
});
