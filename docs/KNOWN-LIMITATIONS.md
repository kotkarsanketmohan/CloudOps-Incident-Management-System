# Scope and limitations

- One shared team. Registration grants read access to operational records. Restrict registration before using confidential data. The public demo passwords are only suitable for disposable local databases.
- Service health is manual. There are no probes, paging integrations, inbound alerts, email delivery or background escalation jobs.
- Notifications poll every 30 seconds. Active pages refresh after local writes, on focus when stale or on reload. Audit history shows the latest 150 events. The board shows up to 100 records per page. Movement waits for server confirmation.
- Lifecycle is forward-only. No reopening, hard deletion or recovery interface. An archived service can still appear in historical records. Reassign outstanding work before deactivating engineers.
- The UI blocks self-demotion and the API refuses self-access changes. Concurrent cross-admin changes require additional transaction safeguards before multi-instance deployment.
- Audit and notification writes follow the incident save. A later failure can leave partial history. Check the record before retrying. Use replica-set transactions or an outbox for stronger guarantees.
- Search uses escaped regular expressions. Analytics and CSV load matching records in memory. Duplicate display names can merge workload summaries. Use database grouping by ID, streamed CSV and dedicated search indexes at scale.
- Charts omit empty days. Data is illustrative. No SLA or uptime estimates are inferred. The overview includes selected-period incident figures and current operational context.
- Theme preference is local to the browser. Notifications have no configurable delivery channels. Advanced motion is limited when reduced motion is selected.
- Compose and CI configurations are supplied for local development and review. Docker, hosted CI, Atlas and native Windows execution were not verified in the creation environment. No hosted deployment or published repository is included.
