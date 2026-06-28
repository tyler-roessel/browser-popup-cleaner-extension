# Popup Cleaner Extension

A small Chrome/Chromium Manifest V3 extension for user-controlled popup and overlay cleanup.

It is intentionally generic:

- Default-off for every site.
- No site-specific rules.
- No anti-detection behavior.
- No data collection or network calls.

## What It Does

When enabled for a hostname, Popup Cleaner can:

- Block `window.open` popups to other origins.
- Block forced new-tab clicks to other origins.
- Remove obvious large fixed overlays.
- Restore page scrolling after an overlay locks the body.

## Install Locally

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Choose this folder:

   `/Users/tylerroessel/Documents/New project 6/browser-popup-cleaner-extension`

5. Open a site, click the Popup Cleaner toolbar icon, and enable it for that hostname.

## Notes

Some sites intentionally break when scripts or overlays are removed. If a page stops working, turn Popup Cleaner off for that hostname and reload the tab.
