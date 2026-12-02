# Vanilla Todo

Riff on the canonical todo list—built entirely with plain HTML, CSS, and modular vanilla JavaScript. An Offline-capable PWA, with zero frameworks, zero build steps, and zero external dependencies. Using local storage, no backend required.

## Features

* **Categories & Focused Lists:** Tag tasks with custom categories (with `<datalist>` autocomplete) and filter down to a single category—such as a standalone shopping or packing list—by selecting from the dropdown or clicking any task's category badge.
* **Target Dates & Overdue Highlighting:** Set optional due dates using the native date picker, sort chronologically or by creation order, and automatically highlight overdue active tasks.
* **Optional Notes & Inline Editing:** Attach extra context to any task and click the edit button (`✎`) or double-click a task to update its title, due date, category, or note inline.
* **Offline-First & Installable (PWA):** Includes a Web App Manifest and Service Worker (`sw.js`) so the app can be installed to a phone, tablet, or Chromebook home screen and used completely offline.
* **Private Local Storage & JSON Backups:** All tasks stay strictly inside the user's browser `localStorage` (no backend or account required), with one-click **Export** and **Import** JSON backup support for moving lists across devices.
* **Accessible by Design:** Uses semantic HTML, `aria-label`, `aria-pressed`, `aria-live`, and descriptive hover tooltips across all controls.

## Project Structure

Every file is intentionally kept small, self-contained, and human-readable:

```text
├── index.html      # Semantic markup and form controls
├── style.css       # Responsive layout, overdue states, and custom checkboxes
├── app.js          # Application state, filtering/sorting, and event delegation
├── storage.js      # localStorage persistence and JSON backup import/export
├── ui.js           # DOM rendering helpers and inline edit forms
├── sw.js           # Service Worker for offline caching
├── manifest.json   # PWA metadata and home-screen configuration
├── favicon.png     # 32x32 browser tab icon
├── icon-192.png    # 192x192 PWA icon
└── icon-512.png    # 512x512 PWA splash/launcher icon
```

## Running Locally

Because the app uses native ES modules (`<script type="module">`) and a Service Worker, serve the folder over HTTP rather than opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

*(Note: When updating cached assets, increment `CACHE_NAME` in `sw.js` so installed clients automatically fetch the latest files.)*

## License

MIT
