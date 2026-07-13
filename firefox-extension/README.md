# Fletch Firefox Companion

## Install temporarily for development

1. Start Fletch and confirm `http://localhost:3000` opens.
2. Open Firefox and visit `about:debugging#/runtime/this-firefox`.
3. Select **Load Temporary Add-on**.
4. Choose this folder's `manifest.json`.
5. Click the Fletch toolbar icon, or right-click any web link.

Temporary extensions are removed when Firefox closes. For permanent use, package/sign the extension through Mozilla Add-ons or use a Firefox edition/policy that permits self-distributed add-ons.

## Features

- Right-click any link: **Download link with Fletch**.
- Right-click any link: **Queue link for later in Fletch**.
- Toolbar popup for pasting one or many links.
- Queue selection, including automatic Float Queue fallback.
- Enter queue or keep for later actions.
- Options page for base URL, default context-menu queue, and action.
- Queue list is loaded live from the configured Fletch server.

The extension calls `POST /api/v3/downloads`; it never uses the removed GET interceptor.
