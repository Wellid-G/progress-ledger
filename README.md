# Progress Ledger

A small personal progress-tracking website based on the sketched model:

- Folders for Work, Study, Life, and Timing.
- Programme cards with target, current progress, status, and monthly note.
- A dashboard that opens each programme into its own progress page.
- A detail editor for workflow/framework, owner/customer information, and pause points.
- An interactive workflow chart with editable, movable, removable, and addable step boxes.
- Same-level workflow branches for alternative paths.
- Quick progress controls for logging small updates without opening the details drawer.
- A stage panel that shows the current workflow stage and the next action.
- Browser `localStorage` persistence, so no backend is required.

Run locally:

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000`.
