# Demo video script (2–3 minutes)

I can't generate video/audio directly, but this script is written to be read almost verbatim while screen-recording — it should produce a clean take in one or two tries.

**Recording tools (free):**
- **OBS Studio** (Windows/Mac/Linux) — record your screen + mic, export as MP4.
- Or **Loom** (browser extension, free tier) — records and gives you a shareable link automatically, which doubles as your "deployed" evidence if you don't want to host a video file.

**Before recording:** have the app open at `http://localhost:3000` (or your deployed URL) with a couple of sample entries already visible, browser window sized reasonably, no other tabs/notifications visible.

---

### 0:00–0:15 — Intro
> "This is a Naira expense tracker built for small and medium businesses in Nigeria. It's a Node and Express app with a SQLite database, and a plain HTML/CSS/JavaScript frontend — no build step, so it's fast to set up and deploy. It covers three things: logging entries, organizing them into categories, and generating reports."

*(Show the Entries screen, already on load.)*

### 0:15–0:50 — Entries
> "Here's the Entries view — every expense the business has logged, with date, description, category, and amount, all in Naira."

- Click **+ New entry**.
> "Adding a new expense takes a few seconds — description, amount, date, category, and how it was paid."
- Fill in: *"Diesel for generator", ₦12,000, today's date, category "Transport & Logistics", payment "Cash"*. Click **Add entry**.
> "It shows up immediately at the top of the list."

- Demonstrate a filter: pick a category from the dropdown, or type in the search box.
> "You can filter by category, date range, or search the description — useful once you've got hundreds of entries."

### 0:50–1:25 — Categories
- Click **Categories** in the sidebar.
> "Categories are how spend gets organized — each one tracks its own entry count and running total."

- Click **+ New category**, name it *"Packaging"*, pick a color, save.
> "New categories are ready to use in entries immediately."

- Point out the totals on existing category cards.
> "Each card shows exactly how much has gone into that category — so at a glance you know your biggest cost centers."

- *(Optional)* Try deleting a category that has entries, show the block message.
> "And categories that already have expenses attached can't be deleted by accident — that protects your historical data."

### 1:25–2:15 — Reports
- Click **Reports** in the sidebar.
> "This is where it comes together. Total spend, average per entry, and top category are always visible up top."

- Point at the trend chart.
> "This line chart shows monthly spend over time — useful for spotting whether costs are creeping up."

- Point at the doughnut chart + legend.
> "And this breaks spend down by category, so you can see exactly where the Naira is going."

- Adjust the date range filters.
> "Both charts respect a date range filter, so you can pull a report for just last month, or a specific quarter."

- Click **Export CSV**.
> "And if you need it in a spreadsheet — for an accountant, a co-founder, whoever — one click exports a CSV with the full category and monthly breakdown."

### 2:15–2:40 — Wrap-up
> "That's entries, categories, and reports — the three core pieces. It's a single Node service, so deployment is one step on Render or Railway, and locally it's just `npm install` and `npm start`, no database server to configure since it's SQLite. Thanks for watching."

---

### Tips for a clean recording
- Do a silent dry run first to check timing — aim to land under 2:45 so you have buffer.
- Zoom your browser to ~110% before recording; small UI text reads poorly on video.
- If you stumble on a line, pause 2 seconds and re-say the sentence — much easier to cut in editing than restarting the whole take.
- End on the Reports screen with the charts visible — it's the most visually convincing frame to close on.
