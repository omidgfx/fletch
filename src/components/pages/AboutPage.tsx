import {BookOpen, Braces, Download, Github, Info, Keyboard, Puzzle, Scale} from "lucide-react";
import {SidebarFooter} from "../SidebarFooter";

const sections = [["about", "About", Info], ["shortcuts", "Shortcuts", Keyboard], ["api-docs", "API documentation", Braces], ["firefox", "Firefox integration", Puzzle], ["license", "License", Scale]] as const;
const shortcuts = [["Ctrl / ⌘ + K", "Focus Quick Download"], ["/", "Focus download search"], ["N", "Open Add Downloads"], ["↑ / ↓", "Move through visible downloads"], ["Home / End", "First or last row"], ["Enter or C", "Toggle connection details"], ["Space or P", "Start, resume, or pause focused download"], ["Delete", "Remove record, preserve file"], ["Shift + Delete", "Remove record and delete file"], ["? or F1", "Open this guide"]];
const MIT = `MIT License

Copyright (c) ${new Date().getFullYear()} Pejman Chatrrouz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

export function AboutPage({section, navigate}: { section: string; navigate: (path: string) => void }) {
    const current = sections.some(([id]) => id === section) ? section : "about";
    return <div className="route-page about-page">
        <aside className="route-sidebar">
            <div className="route-sidebar-title"><span>Fletch v3</span><h2>Information</h2><p>Product, integrations, and
                reference</p></div>
            <nav>{sections.map(([id, label, Icon]) => <button key={id} className={current === id ? "active" : ""}
                                                              onClick={() => navigate(`/about/${id}`)}>
                <Icon/><span>{label}</span></button>)}</nav>
            <SidebarFooter onHome={() => navigate("/")}/></aside>
        <main className="route-content about-content"><select className="route-mobile-select" value={current}
                                                              onChange={event => navigate(`/about/${event.target.value}`)}>{sections.map(([id, label]) =>
            <option key={id} value={id}>{label}</option>)}</select>
            {current === "about" && <>
                <section className="about-page-hero"><img src="/fletch-icon.svg" alt="Fletch icon"/>
                    <div><span>Fletch Downloader · Version 3.3.1</span><h1>Downloads, directed.</h1><p>Fletch is a
                        local-first download workspace for capturing links, routing them through intentional queues,
                        resuming multipart transfers, and retaining an accurate history without turning your device into
                        a database-administration project.</p>
                        <div><a className="button primary" href="https://github.com/omidgfx/fletch" target="_blank"
                                rel="noreferrer"><Github/>View repository</a>
                            <button className="button quiet" onClick={() => navigate("/about/firefox")}><Puzzle/>Firefox
                                companion
                            </button>
                        </div>
                    </div>
                </section>
                <section className="about-prose"><h2>Why Fletch exists</h2><p>Browser download panels are designed for
                    short, individual transfers. Fletch is designed for deliberate batches: a temporary session tonight,
                    a recurring Friday queue, a link captured from Firefox, or a partial file that must survive an
                    interrupted Android process.</p><p>The application keeps large file bytes on disk and stores only
                    metadata in SQLite. Queue schedules are evaluated by the server, progress arrives through
                    Server-Sent Events, and the browser renders a paginated working set rather than the entire
                    history.</p><h2>Queue-centered workflow</h2><p>Session Queues represent finite work and archive
                    after they drain. Routine Queues remain available for recurring windows. Manual controls are
                    explicit about whether they preserve a schedule, use the remaining window, or override time
                    boundaries until the work is complete.</p></section>
                <section
                    className="about-feature-grid">{[["SQLite without a server", "Built-in SQLite, WAL mode, indexed scheduling, and transactional lifetime statistics."], ["Multipart transfers", "Range validation, resumable part files, stream-stall detection, and live connection maps."], ["Local integrations", "Global link drop, POST API, Quick Download, and a Firefox context-menu companion."], ["Accessible workspace", "Fourteen themes, Persian typography, mobile cards, scalable interface, and keyboard navigation."]].map(([t, d]) =>
                    <article key={t}><h3>{t}</h3><p>{d}</p></article>)}</section>
                <footer className="author-footer"><span>Designed and developed by <a href="https://github.com/omidgfx"
                                                                                     target="_blank" rel="noreferrer">Pejman
                    Chatrrouz</a></span><a href="https://github.com/omidgfx/fletch" target="_blank"
                                           rel="noreferrer">github.com/omidgfx/fletch</a></footer>
            </>}
            {current === "shortcuts" && <>
                <header className="doc-heading"><Keyboard/>
                    <div><span>Reference</span><h1>Keyboard shortcuts</h1><p>Control downloads and navigation without
                        reaching for the mouse.</p></div>
                </header>
                <section className="doc-card shortcut-page-table">{shortcuts.map(([key, desc]) => <div key={key}>
                    <kbd>{key}</kbd><span>{desc}</span></div>)}</section>
                <section className="doc-note"><b>List focus</b><p>Click a download row or Tab into the table before
                    using row-specific commands. The focused row receives a theme-colored outline.</p></section>
            </>}
            {current === "api-docs" && <>
                <header className="doc-heading"><Braces/>
                    <div><span>HTTP reference</span><h1>Fletch API documentation</h1><p>The API is intentionally small,
                        JSON-first, and suitable for extensions and local automation.</p></div>
                </header>
                <section className="doc-card"><h2>Base information</h2>
                    <table className="api-table">
                        <tbody>
                        <tr>
                            <th>Default base URL</th>
                            <td><code>http://localhost:3000</code></td>
                        </tr>
                        <tr>
                            <th>Content types</th>
                            <td><code>application/json</code>, <code>text/plain</code>, <code>text/uri-list</code></td>
                        </tr>
                        <tr>
                            <th>Batch limit</th>
                            <td>Configured under Settings → Downloads</td>
                        </tr>
                        <tr>
                            <th>Mixed result</th>
                            <td><code>207 Multi-Status</code> with created and errors arrays</td>
                        </tr>
                        </tbody>
                    </table>
                </section>
                <section className="doc-card"><h2>Add downloads</h2>
                    <div className="endpoint-title"><b>POST</b><code>/api/v3/downloads</code></div>
                    <p>Creates one or many download records. Omit <code>queueId</code> to use Float Queue.</p>
                    <table className="api-table">
                        <thead>
                        <tr>
                            <th>Field</th>
                            <th>Type</th>
                            <th>Description</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr>
                            <td><code>url</code></td>
                            <td>string</td>
                            <td>One HTTP(S) URL.</td>
                        </tr>
                        <tr>
                            <td><code>urls</code></td>
                            <td>string[]</td>
                            <td>Multiple URLs, up to the configured batch limit.</td>
                        </tr>
                        <tr>
                            <td><code>queueId</code></td>
                            <td>string?</td>
                            <td>Queue UUID, <code>main</code>, <code>bulk</code>, or omitted for Float.</td>
                        </tr>
                        <tr>
                            <td><code>action</code></td>
                            <td>start | queue</td>
                            <td>Enter the runnable queue or remain parked.</td>
                        </tr>
                        <tr>
                            <td><code>directory</code></td>
                            <td>string?</td>
                            <td>Safe relative folder override.</td>
                        </tr>
                        <tr>
                            <td><code>chunkCount</code></td>
                            <td>1–16</td>
                            <td>Requested connections when byte ranges are supported.</td>
                        </tr>
                        <tr>
                            <td><code>priority</code></td>
                            <td>-100–100</td>
                            <td>Queue ordering priority.</td>
                        </tr>
                        </tbody>
                    </table>
                    <pre>{`curl -X POST http://localhost:3000/api/v3/downloads \\
  -H "Content-Type: application/json" \\
  -d '{"urls":["https://example.com/a.zip"],"action":"start"}'`}</pre>
                </section>
                <section className="doc-card"><h2>Queue controls</h2>
                    <table className="api-table">
                        <thead>
                        <tr>
                            <th>Method and path</th>
                            <th>Meaning</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr>
                            <td><code>POST /api/queues/:id/run</code></td>
                            <td><code>{`{"mode":"override"}`}</code> runs now; <code>window</code> uses a remaining
                                Session window.
                            </td>
                        </tr>
                        <tr>
                            <td><code>POST /api/queues/:id/pause</code></td>
                            <td>Suspends all active files and preserves resumable progress.</td>
                        </tr>
                        <tr>
                            <td><code>POST /api/queues/:id/stop</code></td>
                            <td>Stops this run. Session timing is removed; Routine recurrence is preserved.</td>
                        </tr>
                        <tr>
                            <td><code>POST /api/queues/:id/revive</code></td>
                            <td>Restores an archived Session Queue as unscheduled and stopped.</td>
                        </tr>
                        </tbody>
                    </table>
                </section>
                <section className="doc-card"><h2>Read endpoints</h2>
                    <table className="api-table">
                        <tbody>
                        <tr>
                            <th><code>GET /api/downloads</code></th>
                            <td>Paginated list with page, pageSize, status, queueId, and search filters.</td>
                        </tr>
                        <tr>
                            <th><code>GET /api/downloads/:id</code></th>
                            <td>Detailed record including timing and chunks.</td>
                        </tr>
                        <tr>
                            <th><code>GET /api/queues</code></th>
                            <td>Queues, runtime states, schedules, and counts.</td>
                        </tr>
                        <tr>
                            <th><code>GET /api/stats</code></th>
                            <td>Lifetime statistics and live queue counts.</td>
                        </tr>
                        <tr>
                            <th><code>GET /api/events</code></th>
                            <td>Server-Sent Events stream for live updates.</td>
                        </tr>
                        </tbody>
                    </table>
                </section>
                <section className="doc-note danger"><b>Security</b><p>These endpoints initiate server-side network
                    requests and disk writes. Keep Fletch private unless authentication, TLS, restrictive CORS, and
                    firewall controls are added.</p></section>
            </>}
            {current === "firefox" && <>
                <header className="doc-heading"><Puzzle/>
                    <div><span>Browser companion</span><h1>Firefox integration</h1><p>Capture any link from its context
                        menu or paste a batch from the toolbar popup.</p></div>
                </header>
                <section className="firefox-download"><img src="/fletch-icon.svg" alt=""/>
                    <div><h2>Fletch Firefox Companion 3.3.1</h2><p>This is a normal static browser download from the
                        Fletch web server. It is not submitted to the download engine and does not create a Fletch
                        record.</p>
                        <div className="firefox-download-actions"><a className="button primary"
                                                                     href="/releases/fletch-firefox-extension-v3.3.1.xpi"
                                                                     download><Download/>Download XPI package</a><a
                            className="button quiet" href="/releases/fletch-firefox-extension-source-v3.3.1.zip"
                            download><Download/>Download source ZIP</a></div>
                    </div>
                </section>
                <section className="doc-card"><h2>Temporary installation</h2>
                    <ol>
                        <li>Download and extract the extension package if necessary.</li>
                        <li>Open <code>about:debugging#/runtime/this-firefox</code>.</li>
                        <li>Select <b>Load Temporary Add-on</b>.</li>
                        <li>Choose <code>manifest.json</code>.</li>
                        <li>Open extension settings and set the Fletch base URL.</li>
                    </ol>
                    <p>Temporary add-ons disappear when Firefox closes. Permanent installation requires Mozilla signing
                        or an appropriate Firefox enterprise/developer policy.</p></section>
                <section className="doc-card"><h2>Capabilities</h2>
                    <ul>
                        <li>Download any right-clicked link with Fletch.</li>
                        <li>Queue a right-clicked link for later.</li>
                        <li>Paste multiple links in the toolbar popup.</li>
                        <li>Select a live queue or automatic Float Queue fallback.</li>
                        <li>Configure the server base URL and default context-menu behavior.</li>
                    </ul>
                </section>
            </>}
            {current === "license" && <>
                <header className="doc-heading"><Scale/>
                    <div><span>Open source</span><h1>MIT License</h1><p>Fletch may be used, modified, distributed,
                        sublicensed, and sold under the following terms.</p></div>
                </header>
                <pre className="license-block">{MIT}</pre>
                <footer className="author-footer"><span>Copyright notice: Pejman Chatrrouz</span><a
                    href="https://github.com/omidgfx/fletch" target="_blank" rel="noreferrer"><BookOpen/>Project
                    repository</a></footer>
            </>}
        </main>
    </div>
}
