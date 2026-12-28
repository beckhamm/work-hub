# Plan (Phase 1)

1. Data model: `projects` {id, name, nameAr, color, status, rules, order} and `tasks` {id, title, projectId, priority 1–4, status, due, waitingOn, steps[], notes, tags[], recur, order, doneAt, sample?}.
2. Store: one document per item. On claude.ai: `data/users/<me>/lists/{projects,tasks}` (private to the signed-in person, synced live). Elsewhere: localStorage. Writes are queued one at a time per item.
3. Parser for quick add, with tests (`tests/nlp.test.js`).
4. Views: Home tiles, Today, Tasks list with filters, Board with drag, Projects, Project page with pinned rules, Settings.
5. Task sheet: every field, autosaves, undo on complete and delete, recurring tasks spawn the next one.
6. Command palette and shortcuts.
7. Verify: parser tests, DOM tests of each flow, sync test with two simulated devices.
