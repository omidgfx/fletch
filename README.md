# Fletch Downloader v3

A local-first multipart download workspace with queue-owned scheduling, browser link capture, a built-in fallback **Float Queue**, real-time progress, theming, and lifetime statistics.

Version: **3.3.1**

## What changed in v3.3.1

- Simplified desktop header with navigation moved into the sidebar.
- Shared sidebar footer with author attribution, repository link, and live server time in the Jalali calendar.
- Mobile Quick Download now opens as a dedicated row below the navigation bar.
- Deterministic extension-color file icons and clickable filenames.
- Direct Firefox XPI and source ZIP downloads.
- Detailed Download Information view with active time, estimated remaining time, live/average speed, full timeline, paths, identifiers, errors, and a connection table.
- Persisted transfer timers exclude paused time and survive restarts.
- Settings is now a routed page with General, Downloads, Float Queue, Performance, Interface, and Advanced category navigation.
- About is now a routed reference center with About, Shortcuts, API Documentation, Firefox Integration, and MIT License sections.
- Direct client-side Firefox extension download from the static `/releases/` path—never through the download engine.
- Vector-only SVG branding in the application, favicon, Firefox toolbar, and notifications.
- Fourteen complete themes, including Sakura Blush, Lavender Lace, Peach Sorbet, and Rose Pine.
- Mobile navigation drawer combines download views, queues, and application destinations.
- Smaller statistics cards and larger interface typography.
- Quick Download now explicitly expands from a parent click on mobile before focusing its input.
- A completely redesigned responsive workspace using bundled Manrope and JetBrains Mono variable fonts.
- Persian and Arabic Unicode ranges render with bundled Vazirmatn while Latin text falls back to Manrope.
- Expandable Quick Download in the top bar with `Ctrl/⌘ + K` focus.
- Arrow-key download navigation and documented keyboard controls.
- Persisted Session Queue and Routine Queue lifecycle state, manual controls, missed-window detection, archiving, and revival.
- Fourteen full application themes, each with persistent light and dark modes.
- A redesigned Fletch icon used by the web app and Firefox extension.
- Global link drag-and-drop: drop one or many HTTP(S) links anywhere in the application.
- A complete Firefox companion with link context menus, configurable base URL/default queue, and a batch toolbar popup.
- The built-in, non-deletable **Float Queue** is now the fallback whenever no queue is selected by the UI, API, extension, or drag-and-drop flow.
- Float Queue behavior is configured from Application Settings; regular queues have their own dedicated settings views.
- Scheduling belongs to a queue. A queue can have recurring active days and daily/overnight start/end windows.
- Queue schedule boundaries are persisted and evaluated by the server, including while the browser is closed.
- Custom themed confirmation dialogs replace browser-native confirms.
- Page-number pagination replaces previous/next-only controls.
- Multipart details now open directly beneath the file's primary progress bar and update while expanded.
- Clearer form labels, descriptions, controls, and less aggressive interface density.
- Number inputs no longer show native browser spinner buttons.
- Server-side pagination; the browser never renders the complete history.
- Chunk rows are fetched only for the expanded download, not joined into every list response.
- SQLite WAL persistence through Node's built-in `node:sqlite`; no PostgreSQL or SQLite daemon.
- Transactional lifetime received-byte counters remain correct when list entries or files are removed.
- Improved downloader validation: identity encoding for byte ranges, Content-Range validation, and a 60-second stream-stall timeout.
- Focused frontend components and backend routes, repositories, services, and utilities.

## Requirements

### Development/build machine

- Node.js **22.13.0 or newer**
- npm (included with Node.js)

Node 22.13+ is required because Fletch uses Node's built-in SQLite implementation. Check it with:

```sh
node --version
node -e "const { DatabaseSync } = require('node:sqlite'); new DatabaseSync(':memory:'); console.log('SQLite OK')"
```

### Production/runtime machine

After `npm run build`, the `dist/` folder requires only:

- Node.js **22.13.0 or newer**
- writable storage for the SQLite database and downloads

It does **not** need `npm install`, `node_modules`, PostgreSQL, an SQLite daemon/CLI, or a native npm module. React, Express, dotenv, and all browser assets are bundled.

> Fletch cannot be a browser-only static site: downloading to server storage, scheduling while the browser is closed, and SQLite persistence require the included Node process. “Static build” here means a self-contained `dist/` runtime plus the Node executable.

## Standard installation

```sh
git clone <your-repository-url> fletch-downloader
cd fletch-downloader
npm install
cp .env.example .env
npm run build
npm start
```

Open <http://localhost:3000>.

For development with Vite middleware:

```sh
npm run dev
```

### Run a copied build without npm dependencies

Build once, then copy the entire `dist/` directory to another computer that has Node 22.13+:

```sh
cd dist
cp .env.example .env       # optional; edit it if needed
node server.cjs
```

On Unix-like systems you can also run `./run.sh`; on Windows use `run.cmd`.

The working directory owns the default `data/` and `downloads/` folders. Set absolute paths in `.env` if you want to launch from arbitrary directories.

## Configuration

Copy `.env.example` to `.env`:

```dotenv
PORT=3000
HOST=0.0.0.0
DB_PATH=./data/fletch.sqlite
DOWNLOAD_DIR=./downloads
CORS_ORIGIN=*
```

- `PORT`: web/API port.
- `HOST`: listen address. Use `127.0.0.1` for local-only access.
- `DB_PATH`: SQLite database file. Its parent folder is created automatically.
- `DOWNLOAD_DIR`: initial default output root. It can later be changed in Settings.
- `CORS_ORIGIN`: origin allowed to call the API. `*` is convenient for local browser extensions; restrict it on an exposed server.

Environment defaults are imported only when no saved setting exists. UI changes are saved in SQLite.

## Android / Termux installation

SQLite is a good fit for this app on Android when one Fletch process owns the database. WAL mode, short transactions, throttled progress writes, and indexes are enabled. Keep the database in Termux private/internal storage—not an SD card, network mount, or shared-storage filesystem with unreliable locking.

1. Install Termux from F-Droid or GitHub (the Play Store build is obsolete).
2. Update packages and install Node:

   ```sh
   pkg update && pkg upgrade
   pkg install nodejs-lts git
   node --version
   ```

   The version must be 22.13.0 or newer. Verify built-in SQLite:

   ```sh
   node -e "const { DatabaseSync } = require('node:sqlite'); new DatabaseSync(':memory:'); console.log('SQLite OK')"
   ```

3. Clone/copy the project into Termux private storage:

   ```sh
   cd ~
   git clone <your-repository-url> fletch-downloader
   cd fletch-downloader
   npm install
   cp .env.example .env
   ```

4. Recommended Termux paths in `.env`:

   ```dotenv
   PORT=3000
   HOST=0.0.0.0
   DB_PATH=/data/data/com.termux/files/home/fletch-downloader/data/fletch.sqlite
   DOWNLOAD_DIR=/data/data/com.termux/files/home/fletch-downloader/downloads
   CORS_ORIGIN=*
   ```

5. Build and run:

   ```sh
   npm run build
   npm start
   ```

6. Open `http://127.0.0.1:3000` on the phone.

### Saving to Android shared storage

Run once:

```sh
termux-setup-storage
```

Then use a path such as:

```dotenv
DOWNLOAD_DIR=/data/data/com.termux/files/home/storage/downloads/Fletch
```

Keep `DB_PATH` under `$HOME/data`, even if finished downloads go to shared storage. Android may suspend Termux in the background; disable battery optimization for Termux or use `termux-wake-lock` during long/scheduled downloads:

```sh
termux-wake-lock
npm start
```

### Run only the built folder on Termux

After building, `dist/` is self-contained apart from Node:

```sh
cd ~/fletch-downloader/dist
cp .env.example .env
./run.sh
```

No PostgreSQL, `sqlite3` CLI, `better-sqlite3`, Python, compiler toolchain, or `node_modules` is needed in this runtime folder.

## Queue lifecycle, controls, and scheduling

Fletch v3.3 treats queues as persisted state machines rather than simple folders. Select a queue in the sidebar to access **Run now**, **Run window**, **Pause**, **Stop**, and **Revive** controls. Controls are disabled when the queue has no pending work.

### Session Queues

A **Session Queue** is a finite, one-time batch:

- It may run immediately or have one exact start and stop date/time.
- Fletch must be running at the start boundary for automatic start.
- Starting Fletch after the start—even while the stop time is still in the future—marks it **Missed window** and never silently starts it.
- **Run window** uses only the remaining scheduled time and preserves the one-time deadline.
- **Run now** bypasses time boundaries and removes the one-time schedule.
- Pausing an auto-started session preserves its schedule. **Run window** resumes within the remaining window; **Resume now** converts it to a manual run and removes the schedule.
- Manual Stop removes the one-time schedule and retains pending files.
- New files added while the session is actively running join that run.
- Once every file completes, the queue is archived instead of deleted. Its download attribution remains visible.
- Archived sessions reject new files until **Revive** is used. Revival returns the queue as an unscheduled, stopped session.

This resolves the “13:15 finished, 13:16 new file” case: the drained Session Queue has already archived, so the new file does not unexpectedly start and is not rescheduled for tomorrow.

### Routine Queues

A **Routine Queue** is reusable and may run continuously or on selected weekdays:

- Recurring schedules have start and stop times, including overnight windows.
- Manual Run starts an override that ignores the current stop boundary until the queue drains, but the recurring schedule definition is preserved.
- Pause and Resume preserve the recurring schedule.
- Stop suppresses the current occurrence. If Stop happens before the next start, that next boundary may start normally; if it happens after a window has begun, the queue waits for the next occurrence.
- New files added while the routine is actively running join immediately.
- A routine remains available after its current files complete.

### Missed windows and sidebar groups

The sidebar places queues into **Running now**, **Needs action**, **Ready**, and **Session archive** groups. Scheduled queues discovered late at process startup appear under Needs action. Session Queues can use Run window while time remains; Routine Queues use Run now for an explicit manual override and otherwise wait for their next recurrence.

### Built-in Float Queue

Float Queue is a non-deletable, unscheduled Routine Queue. It receives downloads whenever no queue is selected by the UI, Quick Download, drag-and-drop, API, or Firefox extension. Its capacity, parts, folder, and pause behavior are configured under Application Settings.

### HOLD and reserved slots

HOLD is a per-queue pause rule. Pausing a file in a HOLD queue reserves its local and global slot, so another file cannot steal that position. The unlock action intentionally releases a held file's slot. Queue-level Pause suspends all active files without losing resumable progress.

## Firefox companion extension

The complete extension is in `firefox-extension/` and is also copied into production `dist/` builds.

Features:

- **Download link with Fletch** on every link context menu;
- **Queue link for later in Fletch** on every link context menu;
- toolbar popup for pasting multiple links;
- live queue selection, including automatic Float Queue fallback;
- configurable Fletch base URL, default context-menu queue, and default action.

Development installation:

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Select **Load Temporary Add-on**.
3. Choose `firefox-extension/manifest.json`.
4. Open the extension's Settings page and set the base URL, normally `http://localhost:3000`.

Temporary add-ons disappear after Firefox closes. See `firefox-extension/README.md` for permanent packaging/signing notes. The release archive also includes a ready-to-load `.xpi` package.

## Themes, light mode, and drag-and-drop

Use **Themes** in the header to choose Signal Bloom, Northern Tide, Paper Orchard, or Studio Mono. Each has a complete light and dark palette. The selected theme and mode are persisted in browser storage. Fonts are bundled, so the interface does not depend on Google Fonts or another CDN.

Drag one or many links from Firefox, another browser, a document, or a text source and drop them anywhere on the Fletch window. A themed drop target opens the batch dialog with detected HTTP(S) URLs. Unless another queue is chosen there, dropped links use Float Queue.

## Quick Download and keyboard navigation

The top bar's Quick Download control expands on focus. Paste a URL and press Enter or use its embedded download button. When a queue is selected, the link is routed there; a currently running queue picks it up immediately. All Downloads and archived-session views fall back to Float Queue.

- `Ctrl/⌘ + K`: focus Quick Download
- `/`: focus search
- `N`: open Add Downloads
- `?` or `F1`: show keyboard shortcuts
- `↑` / `↓`, `Home`, `End`: move through visible download rows
- `Enter` or `C`: toggle multipart details
- `Space` or `P`: start, resume, or pause the focused download
- `Delete`: remove the record and keep the file
- `Shift + Delete`: remove the record and delete the file

## Batch POST API

The old external GET method was removed. Use only:

```text
POST /api/v3/downloads
```

### Plain text

Each non-empty line is a URL. Lines beginning with `#` are ignored.

```sh
curl -X POST http://localhost:3000/api/v3/downloads \
  -H "Content-Type: text/plain" \
  -H "X-Fletch-Queue: main" \
  -H "X-Fletch-Action: start" \
  --data-binary $'https://example.com/a.zip\nhttps://example.com/b.iso'
```

Optional plain-text headers:

- `X-Fletch-Queue`: queue ID (`main`, `bulk`, or a UUID returned by the queue API); omit it for Float Queue
- `X-Fletch-Action`: `start` or `queue`
- `X-Fletch-Directory`: relative output folder
- `X-Fletch-Chunks`: integer from 1 to 16

### JSON

Single link:

```sh
curl -X POST http://localhost:3000/api/v3/downloads \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/file.zip","queueId":"main","action":"start"}'
```

Batch:

```json
{
  "urls": [
    "https://example.com/a.zip",
    "https://example.com/b.iso"
  ],
  "queueId": "bulk",
  "action": "start",
  "directory": "nightly",
  "chunkCount": 4,
  "priority": 10
}
```

`action` values:

- `start`: enter the runnable queue now; queue limits and its recurring schedule decide when it actually starts
- `queue`: park for later; press Start in the UI/API

Scheduling is configured on the selected queue, not in an individual add request. A batch is limited to 1,000 lines.

Queue control endpoints:

- `POST /api/queues/:id/run` with `{"mode":"override"}` — Run now; Session Queue schedules are removed, Routine Queue schedules are preserved.
- `POST /api/queues/:id/run` with `{"mode":"window"}` — use the remaining Session Queue window without bypassing its stop time.
- `POST /api/queues/:id/pause` — suspend active files and preserve queue schedule metadata.
- `POST /api/queues/:id/stop` — stop the current run; removes Session Queue timing but preserves Routine recurrence.
- `POST /api/queues/:id/revive` — return an archived Session Queue as an unscheduled stopped queue. A mixed batch returns HTTP `207` with both `created` and `errors` arrays; valid lines are not discarded because another line is invalid.

## File and list deletion

- **Unlink icon**: removes one database record and preserves the final/partial file.
- **Trash icon**: removes the record and file.
- **Clear list**: defaults to completed records and always preserves files in the UI. It can clear terminal/all records.

Lifetime statistics are in a separate singleton table. Deleting a row or its file never subtracts already received bytes or completed counts. Retransmitted bytes after a non-range restart are counted because they were actually received again.

## Performance model

- Paginated SQL (`LIMIT`/`OFFSET`) and a configurable page size.
- No `json_agg`, full chunk join, or full-history payload.
- Chunks are loaded for only one expanded row.
- Progress events patch at most the current page in React.
- Database progress commits occur at 256 KiB or 1 second per chunk, plus pause/completion flushes.
- Lifetime stats are incremented transactionally; the stats endpoint does not scan all downloads.
- Queue and schedule indexes avoid repeated full-table scheduler work.
- SQLite WAL permits readers while the downloader performs short writes.

For very large histories, search can still scan matching text. Clear old records without deleting files or keep filters narrow.

## SQLite safety notes

Fletch is designed for one Node process and one local SQLite database. Do not run two Fletch server processes against the same download directory/database. SQLite tolerates the expected workload well because large file bytes are never stored in the database—only metadata and throttled counters are.

Back up safely while Fletch is stopped by copying:

```sh
cp data/fletch.sqlite data/fletch.backup.sqlite
```

With WAL active, copying only the main file while the process is writing can miss recent transactions. Stop Fletch first or use an SQLite-aware backup tool.

## Project structure

```text
server.ts                         composition root and shutdown
src/server/app.ts                 Express/Vite/static application
src/server/db/                    SQLite bootstrap and schema
src/server/repositories/          downloads, queues, settings, statistics
src/server/services/              downloader, queue manager, scheduler, factory, SSE
src/server/routes/                focused API route modules
src/server/utils/                 paths, IDs, validation, errors, time
src/components/                   compact UI components
src/components/dialogs/           add, queues, download information, themes, clear, confirmation
src/components/pages/             routed Settings and About/reference pages
src/hooks/                        routing, paginated data, SSE, themes, and global link drop
src/lib/                          frontend API, formatting, and theme palettes
src/types/                        shared model/API types
firefox-extension/                Firefox context menu, popup, options, and icons
releases/                         packaged Firefox .xpi
```

## Useful commands

```sh
npm run dev       # development server
npm run lint      # TypeScript validation
npm run build     # self-contained production dist/
npm start         # run dist/server.cjs
npm run clean     # remove dist/
```

## Security

This is a local download manager, so submitted URLs intentionally cause server-side network requests and files to be written. Do not expose it directly to the public Internet without authentication, TLS, a restrictive firewall/reverse proxy, and a restricted `CORS_ORIGIN`. Subdirectories and filenames are sanitized against traversal, but an unauthenticated public downloader remains dangerous by design.
