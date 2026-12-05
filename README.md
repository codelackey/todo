# Vanilla Todo

Riff on the canonical todo list—built entirely with plain HTML, CSS, and modular vanilla JavaScript. An Offline-capable PWA, with zero frameworks, zero build steps, and zero external dependencies. Using local storage, no backend required.

## Features

## Features

* **Subtasks & Progress Tracking:** Nest checklists under tasks, view live completion badges (e.g., `2/4`), and auto-complete parent tasks when finished.
* **Collapsible New-Task Form:** Keep your view clean using a `+` toggle, complete with a **Close** button and an unsaved-draft confirmation guard.
* **Categories & Quick-Tap Chips:** Tag tasks using `<datalist>` autocomplete or one-tap chips, and filter lists by selecting category badges.
* **Target Dates & Sorting:** Add due dates via a mobile date picker, highlight overdue items, and sort by **Oldest**, **Newest**, or **Due date**.
* **Optional Notes & Inline Editing:** Attach notes and edit task details inline via the edit button (`✎`) or double-click, featuring cancellation and deletion guards.
* **Offline-First (PWA):** Features a Web App Manifest and Service Worker (`sw.js`) for full offline use and home screen installation.
* **Local Storage & JSON Backups:** Stores data privately in browser `localStorage` with one-click JSON **Export** and **Import** support.
* **Accessible by Design:** Built with semantic HTML, ARIA attributes (`aria-label`, `aria-pressed`, `aria-live`), and descriptive tooltips.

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
