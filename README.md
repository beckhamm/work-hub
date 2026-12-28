# بليه ودماغه العاليه · Work Hub

A personal work hub: projects, tasks, a kanban board, a Today view and a tile dashboard.
Arabic (RTL) and English, dark design, works on iPhone and Windows from the browser.

Open source under the MIT licence: use it, fork it, change it.

> تطبيق شخصي لتنظيم الشغل: مشاريع ومهام ولوحة كانبان وصفحة النهارده وداشبورد بالبلاطات. بيشتغل بالعربي والإنجليزي، ومفتوح المصدر لأي حد يستخدمه.

## Use it

**Try it now:** https://work-hub.our-forever-c67d.workers.dev

Or host your own copy:

1. Download or fork this repository.
2. Host the folder on any static host (Vercel, GitHub Pages, Netlify, Cloudflare Pages) or run it locally (below). On Vercel: New Project → import this repository → Deploy. No build step or settings needed.
3. Open it on your phone and add it to your Home Screen. It installs as an app and works offline.

Your tasks are saved in your own browser only. Nothing is sent to any server. Use **Settings → Export backup** to move data between devices.

To start with your own project list, copy the starter list from `js/i18n.js` into a new file `js/profile.js` (ignored by git) and change it there.

**This repository holds code only.** No real tasks, clients, company data or personal details
are ever committed. Your data lives in your Claude account (when opened on claude.ai) or in
your browser's storage (when self-hosted), never in git. Export files are ignored by `.gitignore`.

## Phase 1 (this version)

- **Home dashboard:** large tiles for today's progress ring, overdue, waiting on someone, done this week, inbox and streak, upcoming deadlines, and a row of project tiles.
- **Projects:** colour, Arabic and English name, status, and a pinned **rules** box that shows on every task in the project.
- **Tasks:** title, project, priority (urgent / high / medium / low), status (Inbox, To do, In progress, Waiting on someone, Done, Someday), due date, waiting-on person, sub-steps, notes, tags, and repeat (daily / weekly / monthly).
- **Views:** List (with filters, including Upcoming), Board (drag cards between columns, mouse or long-press on touch), Today.
- **Quick add** in plain words, English or Egyptian Arabic:
  `Send the deck tomorrow !1 #Sales @Sara every week +report`
  - dates: `today`, `tomorrow`, `بكرة`, `النهارده`, `next sunday`, `الخميس الجاي`, `in 3 days`, `بعد 3 ايام`, `2027-01-15`, `15/1`
  - `!1`–`!4` or `!urgent` `!high` `!عاجل` `!عالي` for priority, `#project`, `@person` (waiting on), `+tag`, `every day` / `كل اسبوع` for repeats
- **Command palette:** `Ctrl+K` (or `/`) to search everything and run commands. `N` new task, `1`–`5` switch views.
- **Backup:** export and import JSON from Settings.
- **Starter projects and sample tasks:** one tap each, generic placeholders only. "Remove sample tasks" clears them.

## Where your data is kept

| Opened from | Data lives in | Syncs between phone and PC |
|---|---|---|
| The claude.ai link | Your private per-user space in the artifact's database | Yes |
| Self-hosted (any static host or `localhost`) | That browser's `localStorage` | No, use Export / Import |

## Run it locally

It is plain HTML, CSS and JavaScript with no build step.

```bash
npx serve .        # or: python3 -m http.server 8080
```

Then open the printed address. On a normal host it installs as a PWA (manifest, icons and an offline service worker are included).

## Tests

```bash
npm install   # once, for jsdom
npm test
```

## Structure

```
index.html            app shell
css/app.css           all styles
js/i18n.js            Arabic and English strings, starter project names, sample tasks
js/profile.js         optional, your own starter projects (not committed)
js/nlp.js             quick-add parser (dates, priority, project, person, repeat)
js/store.js           data layer: claude.ai database when available, else localStorage
js/app.js             views, task sheet, command palette, kanban drag
manifest.webmanifest, sw.js, icons/   PWA bits
docs/PRODUCT.md, docs/DESIGN.md, docs/PLAN.md
```

## Roadmap

- **Phase 2:** notes and docs with blocks, `[[links]]` and backlinks, clients and people, smart inbox capture.
- **Phase 3:** sender expiry tracker (Excel import), client watchlist, deliverables with versions, data sources registry, prompt library.
- **Phase 4:** weekly review, achievements log and raise file, points, badges and streaks, focus timer, graph view.
- **Phase 5:** reminders and morning summary, AI assistant.

## Contributing

Issues and pull requests are welcome. Please keep real data out of issues, screenshots and test files.

## Licence

[MIT](LICENSE)
