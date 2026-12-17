# Job Auto-Apply Chrome Extension

A Manifest V3 Chrome extension that opens a popup, lets you choose which job sites to check, and automatically clicks "Easy Apply" / "Apply" buttons on LinkedIn, Naukri, and Indeed — using your own logged-in browser session.

## Install

1. Download or clone this repo.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** → select the folder containing `manifest.json`.
5. The extension icon appears in your toolbar.

## Usage

1. Log in to LinkedIn / Naukri / Indeed in Chrome.
2. Click the extension icon.
3. Enter job role, location, max applications per site, and delay.
4. Select sites and click **Start Applying**.
5. Keep the job tab open. The extension navigates, scrolls, and clicks Apply buttons.
6. Click **Stop** at any time.

## Important notes

- This extension runs in your own browser session. No credentials are sent anywhere.
- LinkedIn/Naukri/Indeed terms may restrict automated activity — use responsibly (small batches, delays).
- Selectors change over time; if a site updates its UI, the extension may need selector updates in `content.js`.

## Files

- `manifest.json` — extension config
- `popup.html` / `popup.js` — popup UI and settings
- `background.js` — tab orchestration
- `content.js` — site-specific apply automation
