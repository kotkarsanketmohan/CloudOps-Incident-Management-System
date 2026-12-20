# Verification guide

Use Node 24. From the repository root run `npm ci`, `npm run lint`, `npm test` and `npm run build`. Use `npm test -w backend` or `npm test -w frontend` to isolate a suite. Backend tests use Node's test runner, Supertest and an ephemeral MongoDB 7.0.24 instance. Frontend tests use Vitest, jsdom and React Testing Library.

The initial run can require a MongoDB binary download. To reuse your installed compatible mongod on Windows set `$env:MONGOMS_SYSTEM_BINARY = (Get-Command mongod).Source` before testing. Tests generate isolated data. They do not connect to the development URI.

## Verification during packaging

- Linux, Node 24, MongoDB 7.0.24. Eight backend cases and five frontend cases passed. A local MongoDB binary was provided to the test runner.
- ESLint and the Vite production build passed. React Router 6 reports informational migration warnings in test output.
- Chromium exercised the production preview with a real Express API and seeded MongoDB. Login, dashboard, list, board, detail, services, analytics and mobile overview were rendered. Creating a record, advancing it to Acknowledged, refreshing to verify persistence and signing out succeeded.
- An initial cache reset left the login view mounted after successful authentication. Preserving the session query fixed the browser flow. A logout test originally invalidated another test's administrator session. It now uses a separate account.
- The following manual checklist is provided for repeatable review. It does not assert that every item has been executed.

## Manual acceptance checklist

- [ ] Start with an empty demo database. Seed once. Confirm the next seed aborts without overwriting records.
- [ ] Register a Viewer and verify prohibited writes return 403 from the API.
- [ ] Use Admin to create a service, change its health and find it with Ctrl+K.
- [ ] Create a Critical incident, assign the demo engineer, then log in as that engineer in a separate browser profile. Check notifications.
- [ ] Add a comment. Advance to In Progress. Verify skipped stages fail. Enter a resolution and close the record.
- [ ] Compare the timeline, dashboard, service counts and CSV with the stored document. Confirm the resolution interval is measured in hours.
- [ ] Drag an incident to an invalid stage and confirm it remains in place. Repeat with the network disabled.
- [ ] Check search, date ranges, pagination, role filtering, service archive protection and incident deletion.
- [ ] Review narrow layouts, keyboard navigation, dark and light themes, and reduced motion.
- [ ] Sign out and revisit a protected page. Check that another user's notices cannot be marked read.
